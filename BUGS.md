# Bug reports

This file records issues observed while developing and running the test suite, plus product issues reported for investigation.

## BUG-001: Cart does not allow changing product quantity

- **Status:** Reported; screenshot attached
- **Area:** Sauce Demo cart
- **Steps to reproduce:**
  1. Log in as `standard_user`.
  2. Add a product, such as Sauce Labs Backpack, to the cart.
  3. Open the cart.
  4. Try to change the product quantity.
- **Expected:** The cart provides a way to increase or decrease the product quantity.
- **Actual:** As reported, the cart has no quantity control, so the quantity cannot be changed from the cart.
- **Impact:** A customer cannot adjust the number of units before checkout; they must remove the item and return to the catalog.
- **Screenshot:** ![Sauce Demo cart showing the quantity as 1 without an editable quantity control](ScreenShots/QuantityIssue.png)
- **Evidence note:** The screenshot shows a `QTY` value of `1` but no visible input or increment/decrement control. The quantity-change behavior still needs reproduction to confirm whether this is a product defect.

## BUG-002: Backpack description exposes an implementation-like function call

- **Status:** Reported; screenshot attached
- **Area:** Sauce Demo product catalog, Sauce Labs Backpack
- **Steps to reproduce:**
  1. Log in as `standard_user`.
  2. Open the product catalog.
  3. Find the Sauce Labs Backpack card and read its description.
- **Expected:** The product description contains customer-facing copy without internal implementation details.
- **Actual:** The description begins with `carry.allTheThings()` followed by the product copy.
- **Impact:** Internal-looking text appears in customer-facing product content and may confuse users.
- **Screenshot:** ![Sauce Labs Backpack description showing carry.allTheThings()](ScreenShots/DescriptionIssue.png)

## BUG-003: Product name exposes a function-like expression

- **Status:** Reported; screenshot attached
- **Area:** Sauce Demo product catalog, red T-shirt
- **Steps to reproduce:**
  1. Log in as `standard_user`.
  2. Open the product catalog and scroll to the red T-shirt product card.
  3. Read the displayed product name.
- **Expected:** Product names are clear customer-facing labels.
- **Actual:** The product name is displayed as `Test.allTheThings() T-Shirt (Red)`, exposing a function-like expression.
- **Impact:** The implementation-like product name may confuse customers and makes the catalog look unfinished.
- **Screenshot:** ![Red T-shirt product name showing Test.allTheThings()](ScreenShots/ProductNameIssue.png)

## BUG-004: Checkout can be completed with an empty cart

- **Status:** Reported; screenshot attached
- **Area:** Sauce Demo checkout
- **Steps to reproduce:**
  1. Log in as `standard_user` with an empty cart.
  2. Open checkout and proceed to the overview page.
  3. Observe that there are no cart items and the total is `$0.00`.
  4. Click **Finish**.
- **Expected:** Checkout should be blocked when the cart contains no products, and the user should be returned to the cart or shown a validation message.
- **Actual:** The checkout overview displays no products, shows an item total of `$0` and total of `$0.00`, and still presents an enabled **Finish** button.
- **Impact:** The user can complete an order without purchasing any product, creating an empty order.
- **Screenshot:** ![Checkout overview with no products, a zero total, and an enabled Finish button](ScreenShots/CheckoutIssue.png)

## BUG-005: Checkout accepts invalid customer name inputs

- **Status:** Reported; reproduction pending
- **Severity / priority:** Low / Low
- **Area:** Sauce Demo checkout, Your Information page
- **Environment:** Windows 10, Microsoft Edge 133.0.3065.92, `standard_user`
- **Steps to reproduce:**
  1. Log in as `standard_user` with `secret_sauce`.
  2. Add one or more products to the cart and proceed to **Checkout: Your Information**.
  3. Enter an edge-case value in the name field: a single character (`a`), spaces only, or emoji only.
  5. Click **Continue**.
- **Expected:** The application displays a validation error for invalid name input.
- **Actual:** The application accepts the input and continues without displaying an error.
- **Impact:** Checkout accepts values that may not represent a valid customer name, reducing the quality of order information.

