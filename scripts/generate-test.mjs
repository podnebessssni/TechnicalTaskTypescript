import { spawnSync } from 'node:child_process';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const actionTypes = new Set([
  'login', 'add_product', 'open_product', 'sort_price_ascending', 'open_cart',
  'remove_first_cart_item', 'start_checkout', 'continue_checkout', 'cancel_checkout', 'finish_checkout',
]);
const assertionTypes = new Set([
  'inventory_loaded', 'product_count', 'product_detail', 'prices_ascending', 'cart_count',
  'cart_contains_product', 'cart_empty', 'cart_page', 'login_error', 'checkout_error',
  'inventory_not_opened', 'checkout_summary', 'order_confirmation',
]);
const actionFields = {
  login: { optional: ['username', 'password'] },
  add_product: { required: ['name'] },
  open_product: { required: ['name'] },
  sort_price_ascending: {},
  open_cart: {},
  remove_first_cart_item: {},
  start_checkout: {},
  continue_checkout: { optional: ['firstName', 'lastName', 'postalCode'] },
  cancel_checkout: {},
  finish_checkout: {},
};
const assertionFields = {
  inventory_loaded: {},
  product_count: { required: ['count'], numeric: ['count'] },
  product_detail: { required: ['name'] },
  prices_ascending: {},
  cart_count: { required: ['count'], numeric: ['count'] },
  cart_contains_product: { required: ['name'] },
  cart_empty: {},
  cart_page: {},
  login_error: { required: ['text'] },
  checkout_error: { required: ['text'] },
  inventory_not_opened: {},
  checkout_summary: {},
  order_confirmation: {},
};

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const inputArg = process.argv[2];

if (!inputArg) {
  console.error('Usage: npm run generate:test -- <path-to-test-case.txt>');
  process.exit(2);
}

const inputPath = path.resolve(process.cwd(), inputArg);
const caseText = await readFile(inputPath, 'utf8');
if (!caseText.trim()) throw new Error('The test case file is empty.');

const model = process.env.LLM_MODEL;
if (!model) throw new Error('Set LLM_MODEL to the model name used by your provider.');
const baseUrl = (process.env.LLM_BASE_URL ?? 'https://api.openai.com/v1').replace(/\/+$/, '');
const apiKey = process.env.LLM_API_KEY;
if (!apiKey && !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(baseUrl)) {
  throw new Error('Set LLM_API_KEY, or use a local OpenAI-compatible endpoint.');
}

const systemPrompt = await readFile(path.join(root, 'prompts', 'test-generation-system.md'), 'utf8');
const pageObjectFiles = [
  'tests/ui/pages/login.page.ts',
  'tests/ui/pages/inventory.page.ts',
  'tests/ui/pages/product.page.ts',
  'tests/ui/pages/cart.page.ts',
  'tests/ui/pages/checkout.page.ts',
];
const pageObjects = await Promise.all(pageObjectFiles.map(async (file) => {
  return `--- ${file} ---\n${await readFile(path.join(root, file), 'utf8')}`;
}));

const endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
const headers = { 'Content-Type': 'application/json' };
if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

const response = await fetch(endpoint, {
  method: 'POST',
  headers,
  signal: AbortSignal.timeout(120_000),
  body: JSON.stringify({
    model,
    temperature: 0,
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `TEST CASE:\n${caseText}\n\nEXISTING PAGE OBJECTS:\n${pageObjects.join('\n\n')}`,
      },
    ],
  }),
});

if (!response.ok) {
  const body = await response.text();
  throw new Error(`LLM request failed (${response.status}): ${body.slice(0, 1200)}`);
}

const payload = await response.json();
const content = payload?.choices?.[0]?.message?.content;
if (typeof content !== 'string') throw new Error('LLM response did not contain choices[0].message.content.');
const plan = parsePlan(content);
validatePlan(plan);

const generatedCode = compilePlan(plan);
const fileBase = path.basename(inputPath, path.extname(inputPath));
const safeName = fileBase.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'generated-case';
const outputDirectory = path.join(root, 'generated-tests');
await mkdir(outputDirectory, { recursive: true });
const outputPath = path.join(outputDirectory, `${safeName}.spec.ts`);
await writeFile(outputPath, generatedCode, 'utf8');
await writeFile(path.join(outputDirectory, `${safeName}.plan.json`), `${JSON.stringify(plan, null, 2)}\n`, 'utf8');
console.log(`Generated: ${path.relative(root, outputPath)}`);

const cliPath = path.join(root, 'node_modules', '@playwright', 'test', 'cli.js');
const run = spawnSync(process.execPath, [cliPath, 'test', '--config', 'playwright.generated.config.ts', path.relative(root, outputPath)], {
  cwd: root,
  stdio: 'inherit',
  env: process.env,
});
if (run.error) throw run.error;
process.exitCode = run.status ?? 1;

function parsePlan(raw) {
  const normalized = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try {
    return JSON.parse(normalized);
  } catch (error) {
    throw new Error(`Could not parse the LLM response as JSON: ${error.message}\nResponse:\n${raw}`);
  }
}

function validatePlan(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) throw new Error('The model output must be a JSON object.');
  if (plan.error) throw new Error(`The case could not be generated: ${plan.error}`);
  if (typeof plan.title !== 'string' || !plan.title.trim()) throw new Error('Generated plan is missing a title.');
  if (!Array.isArray(plan.actions) || plan.actions.length === 0) throw new Error('Generated plan must contain at least one action.');
  if (!Array.isArray(plan.assertions) || plan.assertions.length === 0) throw new Error('Generated plan must contain at least one assertion.');
  for (const action of plan.actions) {
    if (!action || !actionTypes.has(action.type)) throw new Error(`Unsupported generated action: ${action?.type}`);
    validateFields(action, actionFields[action.type]);
  }
  for (const assertion of plan.assertions) {
    if (!assertion || !assertionTypes.has(assertion.type)) throw new Error(`Unsupported generated assertion: ${assertion?.type}`);
    validateFields(assertion, assertionFields[assertion.type]);
  }
}

function validateFields(item, schema) {
  const allowed = new Set(['type', ...(schema.required ?? []), ...(schema.optional ?? [])]);
  for (const field of Object.keys(item)) {
    if (!allowed.has(field)) throw new Error(`Unexpected field "${field}" in ${item.type}.`);
  }
  for (const field of schema.required ?? []) {
    if (!(field in item)) throw new Error(`Missing "${field}" in ${item.type}.`);
  }
  for (const field of [...(schema.required ?? []), ...(schema.optional ?? [])]) {
    if (!(field in item)) continue;
    const value = item[field];
    if ((schema.numeric ?? []).includes(field)) {
      if (!Number.isInteger(value) || value < 0) throw new Error(`Invalid ${field} in ${item.type}; expected a non-negative integer.`);
    } else if (typeof value !== 'string') {
      throw new Error(`Invalid ${field} in ${item.type}; expected a string.`);
    }
  }
}

function quote(value) {
  return JSON.stringify(value);
}

function compilePlan(testPlan) {
  const lines = [
    'import { expect, test } from "@playwright/test";',
    'import { CartPage } from "../tests/ui/pages/cart.page";',
    'import { CheckoutPage } from "../tests/ui/pages/checkout.page";',
    'import { InventoryPage } from "../tests/ui/pages/inventory.page";',
    'import { LoginPage } from "../tests/ui/pages/login.page";',
    'import { ProductPage } from "../tests/ui/pages/product.page";',
    '',
    `test(${quote(testPlan.title)}, async ({ page }) => {`,
    '  const login = new LoginPage(page);',
    '  const inventory = new InventoryPage(page);',
    '  const cart = new CartPage(page);',
    '  const checkout = new CheckoutPage(page);',
    '  const expectedProductPricesCents: number[] = [];',
    '  let product: ProductPage | undefined;',
    '',
  ];

  for (const action of testPlan.actions) {
    switch (action.type) {
      case 'login':
        lines.push('  await login.open();');
        if (action.username !== undefined || action.password !== undefined) {
          lines.push(`  await login.login(${action.username === undefined ? 'undefined' : quote(action.username)}, ${action.password === undefined ? 'undefined' : quote(action.password)});`);
        } else lines.push('  await login.login();');
        break;
      case 'add_product':
        lines.push(`  expectedProductPricesCents.push(await inventory.getProductPrice(${quote(action.name)}));`);
        lines.push(`  await inventory.addProduct(${quote(action.name)});`);
        break;
      case 'open_product':
        lines.push(`  await inventory.openProduct(${quote(action.name)});`);
        lines.push(`  product = new ProductPage(page, ${quote(action.name)});`);
        break;
      case 'sort_price_ascending': lines.push('  await inventory.sortByPriceAscending();'); break;
      case 'open_cart': lines.push('  await inventory.openCart();'); break;
      case 'remove_first_cart_item': lines.push('  await cart.removeFirstItem();'); break;
      case 'start_checkout': lines.push('  await cart.checkout();'); break;
      case 'continue_checkout':
        lines.push(`  await checkout.continue(${action.firstName === undefined ? 'undefined' : quote(action.firstName)}, ${action.lastName === undefined ? 'undefined' : quote(action.lastName)}, ${action.postalCode === undefined ? 'undefined' : quote(action.postalCode)});`);
        break;
      case 'cancel_checkout': lines.push('  await checkout.cancel();'); break;
      case 'finish_checkout': lines.push('  await checkout.finish();'); break;
    }
  }

  if (testPlan.assertions.length) lines.push('');
  for (const assertion of testPlan.assertions) {
    switch (assertion.type) {
      case 'inventory_loaded': lines.push('  await inventory.expectLoaded();'); break;
      case 'product_count': lines.push(`  await expect(inventory.productCards).toHaveCount(${assertion.count});`); break;
      case 'product_detail':
        lines.push(`  product ??= new ProductPage(page, ${quote(assertion.name)});`);
        lines.push('  await product.expectProduct();');
        break;
      case 'prices_ascending':
        lines.push('  const prices = await inventory.getPrices();');
        lines.push('  expect(prices).toEqual([...prices].sort((a, b) => a - b));');
        break;
      case 'cart_count': lines.push(`  await inventory.expectCartCount(${assertion.count});`); break;
      case 'cart_contains_product': lines.push(`  await cart.expectProduct(${quote(assertion.name)});`); break;
      case 'cart_empty': lines.push('  await cart.expectEmpty();'); break;
      case 'cart_page': lines.push('  await cart.expectCurrentPage();'); break;
      case 'login_error': lines.push(`  await login.expectLoginError(${quote(assertion.text)});`); break;
      case 'checkout_error': lines.push(`  await expect(checkout.errorMessage).toContainText(${quote(assertion.text)});`); break;
      case 'inventory_not_opened': lines.push('  await login.expectInventoryNotOpened();'); break;
      case 'checkout_summary': {
        if (!testPlan.actions.some((action) => action.type === 'add_product')) throw new Error('checkout_summary requires at least one add_product action.');
        lines.push('  const expectedSubtotalCents = expectedProductPricesCents.reduce((sum, price) => sum + price, 0);');
        lines.push('  await checkout.expectSummary(expectedSubtotalCents);');
        break;
      }
      case 'order_confirmation':
        lines.push('  // CheckoutPage.finish() asserts the order confirmation after clicking Finish.');
        if (!testPlan.actions.some((action) => action.type === 'finish_checkout')) {
          throw new Error('order_confirmation requires a finish_checkout action.');
        }
        break;
    }
  }
  lines.push('});', '');
  return lines.join('\n');
}
