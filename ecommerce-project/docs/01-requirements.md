# Requirements: E-commerce App v2

| Version | Date | Author | Notes |
|---|---|---|---|
| 0.1 | 2026-12-02 | Aditya Duggirala | First draft |
| 0.2 | 2026-12-14 | Aditya Duggirala | TypeScript conversion covers the backend; shared data shapes (NFR-26) |
| 0.3 | 2026-12-17 | Aditya Duggirala | Hosting, database and login decided (ADR-001 to ADR-003); budget and `trust proxy` updated |

## 1. Purpose
<!-- 1–2 sentences: what does this document cover, and who will read it? -->
This document describes the requirements for version 2 of the Ecommerce Store web app.
It is intended for the developer building v2 and for anyone reviewing the project.

## 2. Scope
### In scope
<!-- What this version includes (TypeScript conversion, login, etc.) -->
- Convert the existing JavaScript codebase, both the React frontend and the Express backend, to TypeScript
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
- Two-factor authentication (MFA)
- Stopping password guessing spread across many IP addresses (CAPTCHA, leaked-password checks, a firewall service); NFR-3 only limits each IP. Planned for v3.
- Native mobile app (the site is responsive instead)
- Admin dashboard and sales reporting
- Real inventory management

## 3. Definitions
<!-- Terms a new developer might not know. Delete this section if there are none. -->
| Term | Meaning |
|---|---|
| HTTPS | Encrypted connection between the browser and the server|
| Session| How the app remembers a user is logged in between page loads|
| Dark mode| An alternate color theme with a dark background | 
| Schema (Zod) | A description of the shape some data must have (which fields, which types, which rules). The app checks real data against it while running, and TypeScript makes its types from it |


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
- FR-15: A shopper can sign up for an account with their name, email and password. (Why: so their cart and orders are saved across browsers and devices.)
- FR-16: A shopper can log in with their email and password. (Why: to get back to their saved cart and orders.)
- FR-17: A shopper can log out, which ends their session on that device. (Why: to protect their account on a shared device.)
- FR-18: A guest can browse and search products without an account, but must log in or sign up to place an order. (Why: browsing stays easy, while every order belongs to an account.)
- FR-19: A logged-in shopper's cart is saved to their account and appears on any device they log in from. A guest's cart is kept in the browser; when they log in or sign up, it's merged into the account cart, and a product in both carts gets the two quantities added together. (Why: to pick up shopping where they left off, without losing what they added as a guest.)
- FR-20: A logged-in shopper's orders are saved to their account and appear on any device they log in from. (Why: to see their order history anywhere.)
- FR-21: A shopper can view and edit their profile (name and phone number); email is changed in settings (FR-30). (Why: to keep their details up to date.)
- FR-22: A shopper can change their password from the settings page by entering their current password. (Why: to keep their account secure.)
- FR-23: A shopper can reset a forgotten password through a link sent to their email. (Why: to get back into their account without contacting support.)
- FR-24: A shopper can switch between light and dark mode with a toggle in the header on every page, and the choice is remembered on their account (or in the browser for guests). (Why: to read comfortably in any lighting.)
- FR-25: A shopper receives an order confirmation email after placing an order. (Why: to have a record of what they bought.)
- FR-26: A shopper can cancel an order from the Orders page while it is still preparing, but not after it has shipped. (Why: to fix a mistake or change their mind before it's sent.)
- FR-27: A shopper must verify their email through a link sent after sign-up before they can place an order. A logged-in shopper can ask for a new link, at most once a minute; sending a new link cancels the older ones. (Why: to make sure the email is real so order and reset emails reach them.)
- FR-28: A shopper can add, edit and delete shipping addresses and choose a default address. (Why: so checkout is faster and orders go to the right place.)
- FR-29: A shopper can use a saved address at checkout. (Why: so they don't retype their address for every order.)
- FR-30: A shopper can change their account email in settings; the new email must be verified through a link before it takes effect. (Why: so login and order emails go to an address they control.)
- FR-31: A shopper can delete their account in settings after confirming with their password. (Why: to remove their data if they no longer want an account.)
- FR-32: A shopper can log out of all devices from settings. (Why: to secure their account if they used a shared or lost device.)

## 6. Non-functional requirements
<!-- Measurable where possible. Format: NFR-# (Category): <requirement> -->
<!-- Categories to consider: Security, Performance, Usability, Reliability, Accessibility, Maintainability -->
- NFR-1 (Security): Passwords are hashed with bcrypt or argon2 before storage and are never stored or logged in plain text.
- NFR-2 (Security): Passwords must be at least 8 characters, and the password field is masked while typing.
- NFR-3 (Security): After 5 failed login attempts from one IP address in 15 minutes, further login attempts from that IP address are blocked for 15 minutes. A successful password reset clears the block.
- NFR-4 (Security): Login errors show a generic message ("Email or password is incorrect") that doesn't reveal which part was wrong.
- NFR-5 (Security): All traffic uses HTTPS, and HTTP requests redirect to HTTPS.
- NFR-6 (Security): Sessions use secure, httpOnly cookies and expire after 7 days or on logout.
- NFR-7 (Security): All database queries use parameterized queries, and all user input is validated on the server.
- NFR-8: Removed; the number is kept so later NFR numbers don't change.
- NFR-9 (Performance): Pages load in under 2 seconds on a typical broadband connection.
- NFR-10 (Compatibility): The site works on the latest two versions of Chrome, Firefox, Safari and Edge, on screens 375px wide and up.
- NFR-11 (Accessibility): All features can be used with a keyboard, images have alt text, and text meets WCAG 2.1 AA color contrast in both light and dark mode.
- NFR-12 (Reliability): The site targets 99% uptime, and the database is backed up daily.
- NFR-13 (Reliability): If a request fails, the shopper sees a clear error message instead of a blank or broken page.
- NFR-14 (Usability): A new shopper can sign up, add an item and place an order in under 3 minutes without help.
- NFR-15 (Maintainability): The codebase uses TypeScript in strict mode, passes linting, and has automated tests for every v2 functional requirement.
- NFR-16 (Privacy): Only the data needed for the store is collected (name, email, password hash, orders), and no payment card data is stored.
- NFR-17 (Security): Password reset and email verification links are single-use and expire after 1 hour.
- NFR-18 (Security): The "forgot password" form shows the same message whether or not the email has an account ("If an account exists, we've sent a link"), so it doesn't reveal who has accounts.
- NFR-19 (Security): Changing the password, changing the email or deleting the account requires entering the current password.
- NFR-20 (Security): Changing the password logs the shopper out of all other devices.
- NFR-21 (Privacy): Deleting an account permanently removes the shopper's personal data and everything tied to it, including past orders, cart, addresses and sessions. (A real store would anonymize orders to keep sales records; this portfolio project has no real sales.)
- NFR-22 (Usability): Forms show a clear message next to each field with an error (for example "Enter a valid email") instead of only a general error.
- NFR-23 (Performance): Verification, password reset and order confirmation emails are handed to the email service within 10 seconds of the action, and usually arrive within 1 minute.
- NFR-24 (Reliability): If an email fails to send, the shopper's action still succeeds, the failure is logged, and the shopper can request the link again with a "Resend" button.
- NFR-25 (Security): Order cancellation is checked on the server, so an order that has already shipped can't be cancelled even if the page is out of date.
- NFR-26 (Maintainability): Each shape of data sent between the browser and the server (request bodies and API responses) is defined once and shared by both sides, and is checked while the app runs: the server rejects requests that don't match, and the frontend detects responses that don't match. Changing a shape in one place updates both sides.


## 7. Assumptions & constraints
<!-- What are you assuming is true? What limits do you have (time, budget, tools)? -->
- Solo developer working about 3 project blocks a week (Mon/Wed/Fri afternoons), alongside job prep.
- Budget: about $25 a month for v2 hosting (RDS about $13–16, Elastic Beanstalk about $11, the rest close to $0), paid from AWS credits (about $77, expiring 2027-03-15) and then out of pocket. The domain is about $13–15 a year, paid separately. Billing alarms at $10 and $25 a month from day one; v1 is shut down when v2 goes live; RDS is created only in deploy week and stopped between demos if credits run low. The email service must have a free tier.
- Stack is fixed: React + TypeScript front end, Node/Express + TypeScript API, PostgreSQL database queried with `pg` and parameterized SQL (no ORM; v1's Sequelize and SQLite are removed), Zod schemas shared by the front end and API. Hosted on AWS: React on S3 + CloudFront, the API on Elastic Beanstalk (Docker), PostgreSQL on RDS, a Route 53 domain with HTTPS (ADR-001, ADR-002).
- This is a portfolio project: no real customers, payments or shipping. Product data is demo data.
- The v1 features (FR-1 to FR-14) keep working throughout the v2 work.
- I'm learning React, TypeScript, JavaScript, HTML, CSS, AWS and PostgreSQL as I build, so tasks may take longer than estimated.
- The login lock (NFR-3) depends on knowing each visitor's real IP address. Express's `trust proxy` setting must equal the number of proxies in front of the server: 0 locally, and 2 when deployed (CloudFront, then nginx on the Elastic Beanstalk instance, ADR-001). Check it in deploy week by logging the IP Express sees for a test request; it must be my own IP, not CloudFront's. It becomes 3 if a load balancer is added in v3. Too low and every visitor shares one lock; too high and attackers can fake their IP with the `X-Forwarded-For` header and never get locked.
- Known v2 limitation: an attacker using many IP addresses gets 5 guesses per IP every 15 minutes (fix planned for v3, see Out of scope).
- Known v2 limitation, accepted: people sharing one IP address (an office or school network) share one lock, so one person's failed logins can block the others for 15 minutes. Rare and harmless for a small store.

## 8. Open questions
<!-- Decisions you haven't made yet -->
- ~~Build login myself (bcrypt + sessions) or use an auth library?~~ Decided: build it myself, with proven libraries for hashing and random tokens. See [ADR-003](adr/003-build-login-myself.md).
- ~~Where should the app be hosted on AWS?~~ Decided: React on S3 + CloudFront, the API on Elastic Beanstalk (Docker), a Route 53 domain with HTTPS. See [ADR-001](adr/001-hosting-on-aws.md).
- ~~Where should PostgreSQL run: Amazon RDS (cost?) or a free hosted option?~~ Decided: RDS, db.t4g.micro, created in deploy week. See [ADR-002](adr/002-database-rds.md).
- Which email service for password reset and order emails (Resend, Amazon SES, other)?
- ~~How does an order move from "preparing" to "shipped" in a demo with no real shipping?~~ Decided: time-based. The server works out each item's status from the current time (preparing → shipped → delivered). How long an order stays "preparing" (the cancel window), and what the `status` column still stores, are settled in the Cancel order feature spec.
- ~~Convert all of v1 to TypeScript before starting v2 features, or convert as I go?~~ Decided: file by file, frontend and backend, before the new v2 routes are written. See 06-typescript-migration.md.