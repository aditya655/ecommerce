# User Stories: E-commerce App v2
_Last updated: 2026-12-14_

<!--
Format:  As a <user>, I want <goal> so that <reason>.
Acceptance criteria (AC) use Given / When / Then: cover the happy path AND at least one failure case.
Keep each story small enough to build in a day or two.
Priority: Must / Should / Could.
"Tests" lists the test IDs from 05-test-plan.md that prove this story works.
-->

## Epic: Account

### US-1: Sign up
As a new shopper, I want to sign up for an account so that my cart and orders are saved and I can use them on any device.
**Covers:** FR-15  ·  **Priority:** Must  ·  **Tests:** TC-1.1 to TC-1.6, TC-2.5

- **AC-1.1** Given I'm on the sign-up form, when I enter my name, a new email and a password of at least 8 characters, then my account is created and I'm logged in.
- **AC-1.2** Given an account already exists with my email, when I try to sign up with it, then I see "An account with this email already exists" and no new account is created.
- **AC-1.3** Given I enter a password shorter than 8 characters, when I submit, then I see the password rules and no account is created.
- **AC-1.4** Given I enter an email that isn't in a valid format (like "bob@" or "bobgmail.com"), when I submit, then I see an error next to the email field and no account is created.

---

### US-2: Verify email
As a new shopper, I want to verify my email through a link so that order and password reset emails reach me.
**Covers:** FR-27  ·  **Priority:** Should  ·  **Tests:** TC-2.1 to TC-2.9, NT-5

- **AC-2.1** Given I just signed up, when I click the verification link in my email, then I'm taken to the site and see "Your email is verified."
- **AC-2.2** Given my verification link has expired or was already used, when I click it, then I see "This link is no longer valid" and a button to send a new one.
- **AC-2.3** Given I haven't verified my email, when I try to place an order, then I'm asked to verify my email first and the order isn't placed.

---

## Epic: Login

### US-3: Log in and log out
As a returning shopper, I want to log in and log out so that I can get back to my saved cart and orders, and keep my account safe on shared devices.
**Covers:** FR-16, FR-17  ·  **Priority:** Must  ·  **Tests:** TC-3.1 to TC-3.7, NT-1 to NT-4

- **AC-3.1** Given I'm on the login form, when I enter my correct email and password, then I'm logged in, taken back to the page I was on, and the header shows an Account menu instead of "Log in."
- **AC-3.2** Given I'm on the login form, when I enter a wrong password or an email with no account, then I see "Email or password is incorrect" and stay logged out.
- **AC-3.3** Given I'm logged in, when I click Log out, then my session ends, I'm shown the homepage as a guest, and opening my Orders or Settings asks me to log in again.

---

### US-4: Reset forgotten password
As a shopper who forgot my password, I want to reset it through an email link so that I can get back into my account without help.
**Covers:** FR-23  ·  **Priority:** Should  ·  **Tests:** TC-4.1 to TC-4.8, NT-4, NT-5

- **AC-4.1** Given I'm on the "Forgot password" form, when I enter my email and submit, then I see "If an account exists, we've sent a reset link" (the same message whether or not the email has an account).
- **AC-4.2** Given I received a reset email, when I click the link and enter a new valid password, then my password is changed and I can log in with it.
- **AC-4.3** Given my reset link has expired or was already used, when I click it, then I see "This link is no longer valid" and can request a new one.
- **AC-4.4** Given I'm on the reset page from a valid link, when I enter a new password that's under 8 characters or the same as my current password, then I see an error next to the field and my password doesn't change.

---

### US-5: Log out of all devices
As a logged-in shopper, I want to log out of all devices so that my account is safe if I used a shared or lost device.
**Covers:** FR-32  ·  **Priority:** Could  ·  **Tests:** TC-5.1, TC-5.2, SC-1, SC-3

- **AC-5.1** Given I'm logged in on more than one device, when I click "Log out of all devices," then every session ends and each device asks me to log in again.
- **AC-5.2** Given I'm not logged in, when I try to open the "Log out of all devices" option, then I'm asked to log in first.

---

## Epic: Shopping with an account

### US-6: Log in to check out
As a guest, I want to be asked to log in or sign up when I check out so that my order is saved to my account.
**Covers:** FR-18  ·  **Priority:** Must  ·  **Tests:** TC-6.1 to TC-6.14, TC-2.5

- **AC-6.1** Given I'm a guest with items in my cart, when I click "Place your order," then I'm asked to log in or sign up, and my cart items are still there afterward.
- **AC-6.2** Given I'm logged in and verified, when I click "Place your order," then the order is placed without asking me to log in.
- **AC-6.3** Given I'm a guest, when I browse and search products, then everything works without asking me to log in.

---

### US-7: Cart and orders saved across devices
As a logged-in shopper, I want my cart and orders saved to my account so that I can see them on any device I log in from.
**Covers:** FR-19, FR-20  ·  **Priority:** Must  ·  **Tests:** TC-7.1 to TC-7.5, TC-6.7

- **AC-7.1** Given I added items to my cart on my laptop while logged in, when I log in on my phone, then the same items and quantities are in my cart.
- **AC-7.2** Given I placed an order on one device, when I log in on another device, then the order appears on my Orders page.
- **AC-7.3** Given I log out, when another person opens the site on the same device, then they don't see my cart or orders.

---

### US-8: Order confirmation email
As a shopper who just placed an order, I want a confirmation email so that I have a record that the order went through.
**Covers:** FR-25  ·  **Priority:** Should  ·  **Tests:** TC-8.1, TC-8.2

- **AC-8.1** Given I just placed an order, when I check my email, then I have a confirmation with the order ID, items and total, and a link to my Orders page.
- **AC-8.2** Given the confirmation email fails to send, when I place the order, then the order is still placed and appears on my Orders page.

---

### US-9: Cancel an order
As a shopper who changed my mind, I want to cancel an order before it ships so that I don't receive something I no longer want.
**Covers:** FR-26, NFR-25  ·  **Priority:** Should  ·  **Tests:** TC-9.1 to TC-9.7

- **AC-9.1** Given I have an order that is still preparing, when I click "Cancel order" and confirm, then the order shows as Cancelled.
- **AC-9.2** Given my order has already shipped, when I view it on the Orders page, then there's no cancel option.
- **AC-9.3** Given my Orders page is out of date and the order shipped in the meantime, when I click "Cancel order," then I see "This order has already shipped" and it isn't cancelled.
- **AC-9.4** (Could) Given I just cancelled an order, when I check my email, then I have a cancellation confirmation with the order ID.

---

## Epic: Profile

### US-10: Edit name and phone
As a logged-in shopper, I want to edit my name and phone number so that my account details stay up to date.
**Covers:** FR-21  ·  **Priority:** Should  ·  **Tests:** TC-10.1 to TC-10.5

- **AC-10.1** Given I'm on my profile page, when I change my name or phone number and click Save, then I see "Profile updated" and the new details appear in my profile.
- **AC-10.2** Given I enter an empty name or an invalid phone number, when I click Save, then I see an error next to that field and nothing is saved.

---

### US-11: Manage shipping addresses
As a logged-in shopper, I want to save shipping addresses and pick a default so that checkout is faster and orders go to the right place.
**Covers:** FR-28, FR-29  ·  **Priority:** Should  ·  **Tests:** TC-11.1 to TC-11.9

- **AC-11.1** Given I'm on my profile, when I add an address with all required fields and click Save, then it appears in my address list.
- **AC-11.2** Given I have more than one address, when I mark one as default, then it's pre-selected at checkout.
- **AC-11.3** Given I leave a required field empty (like the city or ZIP code), when I click Save, then I see an error next to that field and the address isn't saved.
- **AC-11.4** Given I have a saved address, when I edit or delete it, then the change appears in my list right away.

---

## Epic: Settings

### US-12: Change password
As a logged-in shopper, I want to change my password so that I can keep my account secure.
**Covers:** FR-22  ·  **Priority:** Must  ·  **Tests:** TC-12.1 to TC-12.6

- **AC-12.1** Given I'm in settings, when I enter my current password and a valid new password, then my password is changed and my other devices are logged out.
- **AC-12.2** Given I enter the wrong current password, when I submit, then I see "Current password is incorrect" and my password doesn't change.
- **AC-12.3** Given my new password is under 8 characters, when I submit, then I see the password rules and my password doesn't change.
- **AC-12.4** Given my new password is the same as my current password, when I submit, then I see an error and my password doesn't change.

---

### US-13: Change email
As a logged-in shopper, I want to change my email so that login and order emails go to an address I use.
**Covers:** FR-30  ·  **Priority:** Should  ·  **Tests:** TC-13.1 to TC-13.5, NT-5

- **AC-13.1** Given I'm in settings, when I enter a new email and my current password, then a verification link is sent to the new email, and my login email doesn't change yet.
- **AC-13.2** Given I received the verification link, when I click it, then my account email changes to the new one, and I log in with it from now on.
- **AC-13.3** Given the new email is already used by another account, when I submit, then I see "This email is already in use" and nothing changes.

---

### US-14: Light and dark mode
As a shopper, I want to switch between light and dark mode so that the site is comfortable to read in any lighting.
**Covers:** FR-24  ·  **Priority:** Should  ·  **Tests:** TC-14.1 to TC-14.4

- **AC-14.1** Given I'm on any page, when I switch to dark mode, then the whole site changes to the dark theme right away.
- **AC-14.2** Given I chose dark mode while logged in, when I log in on another device, then the site loads in dark mode.
- **AC-14.3** Given I'm a guest, when I switch modes, then my choice is kept for that browser until I clear it.

---

### US-15: Delete account
As a shopper who no longer wants an account, I want to delete it so that my personal data is removed.
**Covers:** FR-31  ·  **Priority:** Could  ·  **Tests:** TC-15.1 to TC-15.5

- **AC-15.1** Given I'm in settings, when I click "Delete account" and confirm with my password, then my account and personal data are removed, I'm logged out, and I can't log in with that email anymore.
- **AC-15.2** Given I enter the wrong password, when I confirm deletion, then I see "Password is incorrect" and my account isn't deleted.
- **AC-15.3** Given I click "Delete account," when the confirmation appears, then it clearly warns that this can't be undone before I confirm.
- **AC-15.4** Given I have an order that hasn't been delivered or cancelled, when I click "Delete account," then I see "You have orders that haven't been delivered yet. Wait for them to arrive or cancel them before deleting your account," and my account isn't deleted.

---

## Build order
<!-- Story IDs in the order you'll build them, and one line on why. -->
1. US-1 Sign up — everything else needs accounts to exist.
2. US-3 Log in and log out — the core of the account system; needed to test every later story.
3. US-7 Cart and orders saved to the account — moves cart and orders into the database; checkout, emails and cancelling depend on it.
4. US-6 Log in to check out — connects the existing checkout to accounts.
5. US-2 Verify email — first story that needs the email service, so set it up here.
6. US-4 Reset forgotten password — reuses the email setup and link tokens from US-2.
7. US-8 Order confirmation email — reuses the email setup; needs saved orders from US-7.
8. US-9 Cancel an order — needs saved orders with a status from US-7.
9. US-10 Edit name and phone — simple profile edit; starts the profile page.
10. US-11 Manage shipping addresses — builds on the profile page; then wire into checkout.
11. US-12 Change password — first settings feature; needs login.
12. US-13 Change email — reuses the verification link from US-2.
13. US-14 Light and dark mode — independent; can move earlier as a quick win.
14. US-15 Delete account — last of the account features, since it removes everything the others create.
15. US-5 Log out of all devices — "Could" priority; build only if time allows.