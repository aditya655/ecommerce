# Requirements: <Ecommerce> v2

| Version | Date | Author | Notes |
|---|---|---|---|
| 0.1 | 2026-12-02 | Aditya Duggirala | First draft |

## 1. Purpose
<!-- 1–2 sentences: what does this document cover, and who will read it? -->
This document describes the requirements for version 2 of the Ecommerce Store web app.
It is intended for the developer building v2 and for anyone reviewing the project.

## 2. Scope
### In scope
<!-- What this version includes (TypeScript conversion, login, etc.) -->
- Convert the existing JavaScript codebase to TypeScript
- User accounts: sign up, log in, and log out
- Profile page (view and edit account details)
- Settings page, including a light/dark mode preference
- Saved cart and order history tied to the user's account
- Email notifications for the order confirmation
- HTTPS for the live site

### Out of scope
<!-- What you are deliberately NOT doing in this version -->
- Real payment processing (checkout creates an order but no money is charged)
- Real shipping and delivery
- SMS/text notifications (planned for a later version)
- Password reset and email verification
- Admin dashboard and sales reporting
- Real inventory management

## 3. Definitions
<!-- Terms a new developer might not know. Delete this section if there are none. -->
| Term | Meaning |
|---|---|
| HTTPS | Encrypted connection between the browser and the server|
| Session| How the app remembers a user is logged in between page loads|
| Dark mode| An alternate color theme with a dark background | 


## 4. Business requirement
<!-- Who uses this store, what problem does it solve for them and for the business? No tech words. -->

Online shoppers want to buy products without traveling to a physical store, at whatever time fits their schedule. 

Version 1 lets them browse, add items to a cart and place orders, but everything is stored in their browsers: carts and order history are lost if they switch devices or clear their data.

Version 2 adds user accounts so returning customers keep their cart, order history and preferences on any device, and receive email confirmation of their orders. 

This helps the business keep returning customers and builds trust in the store.

## 5. Functional requirements
### Existing (v1)
<!-- One behavior per line. Format: FR-#: <what it does> (Why: <why a shopper needs it>) -->
- FR-1: A shopper can see all products on the homepage, each with its image, name, rating, review count and price. (Why: to browse what's for sale.)
- FR-2: A shopper can go to the home, orders or checkout page from the header on the store pages, and return home from the checkout page by clicking the logo. (Why: to move around the store quickly.)
- FR-3: A shopper can choose a quantity and add that many of a product to the cart. (Why: to buy more than one at a time.)
- FR-4: A shopper can see the number of items in the cart in the header, updated as items are added. (Why: to know what's in the cart without opening it.)
- FR-5: A shopper can see matching product suggestions while typing in the search bar and select one. (Why: to find a specific product fast.)
- FR-6: A shopper can search for a product and see a results page with only the matching products. (Why: to narrow down a large catalog.)
- FR-7: A shopper can review every cart item on the checkout page, with its image, name, price and quantity. (Why: to confirm the order before paying.)
- FR-8: A shopper can update the quantity of a cart item or delete it on the checkout page. (Why: to fix mistakes before ordering.)
- FR-9: A shopper can choose a delivery option for each item, and see its delivery date and shipping cost. (Why: to trade speed against cost.)
- FR-10: A shopper can see a payment summary with item total, shipping, tax and order total, updated when the cart or delivery options change. (Why: to know exactly what they'll pay.)
- FR-11: A shopper can place an order, which empties the cart and adds the order to the Orders page. (Why: to complete the purchase.)
- FR-12: A shopper can see past orders with the order date, total, order ID and each item's expected delivery date. (Why: to keep track of what they bought.)
- FR-13: A shopper can add a past order's item to the cart again from the Orders page. (Why: to reorder quickly.)
- FR-14: A shopper can open a tracking page for an item and see its arrival date, quantity and whether it is preparing, shipped or delivered. (Why: to know when it will arrive.)

### New (v2)
- FR-:

## 6. Non-functional requirements
<!-- Measurable where possible. Format: NFR-# (Category): <requirement> -->
<!-- Categories to consider: Security, Performance, Usability, Reliability, Accessibility, Maintainability -->
- NFR-1 ():

## 7. Assumptions & constraints
<!-- What are you assuming is true? What limits do you have (time, budget, tools)? -->
-

## 8. Open questions
<!-- Decisions you haven't made yet -->
-