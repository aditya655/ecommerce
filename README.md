# Ecommerce Store (React + Node)

A full-stack online store: a **React** front end talking to a **Node/Express** REST API with a SQL database, deployed together on **AWS Elastic Beanstalk**.

**Live site:** http://ecommerce-project-env.eba-4aj7mjpj.us-west-2.elasticbeanstalk.com/

![Homepage screenshot](docs/screenshot.png)

## Who built what

- **Front end** (`ecommerce-project/`): I built it in React by following [SuperSimpleDev's React course](https://github.com/SuperSimpleDev/ecommerce-project), starting from the course's HTML/CSS.
- **Back end** (`ecommerce-backend/`): this is SuperSimpleDev's backend. I didn't write it. My only change is the cart quantity validation described below.
- **My own work:**
  - Deployed the full stack (React build served by the Express server) to AWS Elastic Beanstalk
  - **Live search suggestions** in the header: a dropdown of up to 8 matching products as you type, arrow-key navigation, Enter to search, Escape to close, and a shareable results URL (`/?search=socks`) that filters the homepage
  - **"10+" quantity option**: pick 1–10 from the dropdown, or choose 10+ to type any amount up to 999. I changed the backend's cart API to match: it allowed 1–10 before, and now it accepts whole numbers from 1 to 999 and stops one item's total from going over 999.

Next I plan to add user accounts with login, my own database setup, and security hardening. Those parts will be my own work.

## Features

- **Homepage:** product grid with ratings and prices, add to cart with a quantity picker, and search
- **Checkout:** update quantities, delete items, choose a delivery option per item, and see a payment summary with tax
- **Orders:** order history with a "Buy it again" button
- **Tracking:** a per-product tracking page (`/tracking/:orderId/:productId`)
- The cart is stored on the server, so it survives a page reload

## Tech

| Area | Tools |
| --- | --- |
| Front end | React 19, React Router 7, Vite, Axios, Day.js |
| Back end | Node, Express, Sequelize, SQLite (via sql.js) |
| Testing | Vitest, React Testing Library, jsdom |
| Hosting | AWS Elastic Beanstalk (one Node app serves both the API and the built React files) |

## Project structure

```
ecommerce-project/      React front end (Vite)
  src/
    components/         shared Header (with search suggestions)
    pages/              home, checkout, orders, tracking (one folder each)
    util/               money formatting and search matching, with tests
ecommerce-backend/      Express API (SuperSimpleDev)
  routes/               /api/products, /api/cart-items, /api/orders, ...
  models/               Sequelize models
  dist/                 built front end, served by Express
```

## Run it locally

You need Node 22 or newer. Use two terminals:

```bash
# Terminal 1: the API on http://localhost:3000
cd ecommerce-backend
npm install
npm run dev

# Terminal 2: the React dev server (proxies /api and /images to port 3000)
cd ecommerce-project
npm install
npm run dev
```

Run the front-end tests with `npx vitest` from `ecommerce-project/`.

## Deploying

1. `cd ecommerce-project && npm run build` writes the production build into `ecommerce-backend/dist`.
2. `cd ../ecommerce-backend && npm run zip` creates `ecommerce-backend-N.zip`.
3. Upload that zip as a new version in the Elastic Beanstalk environment.

## Limitations

- There are no user accounts yet, so everyone who visits shares one cart and one order history.
- The database is a SQLite file on the server. It resets to the default data on each redeploy.
- No real payments.
