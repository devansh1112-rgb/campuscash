# CampusCash — Cloud-Based Student Expense Tracker (UCT512)

## Project overview
CampusCash is a cloud-based student expense tracker. Students create an account, record expenses, categorize spending, set a monthly budget and view category-wise analytics. Records are stored in Google Cloud Firestore and synchronized through Firebase services.

## Cloud computing used
- **Firebase Hosting:** managed hosting, HTTPS and globally distributed content delivery.
- **Cloud Firestore:** managed NoSQL cloud database for expense and budget records.
- **Firebase Authentication:** managed email/password authentication.
- **Firestore Security Rules:** user-level access control so each student can access only their own records.

## Features
- Student registration and login
- Add and delete expense records
- Categories: Food, Travel, Education, Shopping, Entertainment, Health and Other
- Monthly budget creation and remaining-budget calculation
- Category-wise doughnut chart
- Responsive dashboard
- Real-time Firestore updates

## Architecture
Student browser → Firebase Hosting (HTTPS) → Firebase Authentication
                                     ↘ Cloud Firestore
Firestore Security Rules validate authenticated user identity and ownership of each record.

## Setup and deployment (Mac)

### 1. Create Firebase project
1. Open https://console.firebase.google.com/
2. Sign in with a Google account and choose **Add project**.
3. Project name: `campuscash-uct512` (or another available unique ID).
4. Google Analytics is optional; it can be disabled for this academic demo.
5. In Project Overview, click **Add app** → Web (`</>`).
6. Register the app as `CampusCash Web`.
7. Copy the Firebase configuration object shown by the console.

### 2. Enable Authentication
1. Firebase Console → Build → Authentication → Get started.
2. Open Sign-in method.
3. Enable **Email/Password** and save.

### 3. Create Cloud Firestore
1. Firebase Console → Build → Firestore Database → Create database.
2. Choose **Start in production mode**.
3. Select a nearby region and create the database.
4. Open the **Rules** tab.
5. Replace the starter rules with the contents of `firestore.rules` and click Publish.

### 4. Add Firebase web configuration
1. Open `public/app.js` in VS Code or a text editor.
2. Find `const firebaseConfig = { ... }`.
3. Replace each `PASTE_...` placeholder with the exact values from Firebase Console → Project settings → Your apps → SDK setup and configuration.
4. Save the file. Do not publish private service-account keys. The web config is intended for client apps; Firestore Security Rules protect data.

### 5. Install Firebase CLI
Install Node.js LTS from https://nodejs.org/ if it is not already installed.
Open Terminal in the project folder and run:

```bash
npm install -g firebase-tools
firebase login
```

A browser opens. Sign in with the same Google account used for Firebase.

### 6. Initialize and deploy
In Terminal, make sure you are in the project folder (the folder containing `firebase.json`), then run:

```bash
firebase projects:list
firebase use --add
```

Select your Firebase project and use `default` as the alias. Then deploy Hosting and Firestore rules:

```bash
firebase deploy
```

The CLI prints a Hosting URL, normally `https://YOUR_PROJECT_ID.web.app`. Open it and test the application.

If `firebase use --add` is not convenient, create `.firebaserc` from `.firebaserc.example`, replace the project ID, then run `firebase deploy`.

## Demonstration test plan
1. Open the public `web.app` URL.
2. Create a test student account using an email you control.
3. Sign in.
4. Add a Food expense of ₹150 and a Travel expense of ₹80.
5. Set a monthly budget of ₹5,000.
6. Show total spent (₹230), remaining budget (₹4,770), transaction list and category chart.
7. Refresh the page. Confirm records remain because they are stored in Cloud Firestore.
8. Sign out and sign back in.
9. If possible, create a second test account and show that it cannot see the first account's expenses.

## Suggested viva explanation
**Why is this a cloud computing project?** The application uses managed cloud services for hosting, authentication and persistent database storage. The browser communicates with Firebase services over the internet; no local database server is required.

**Which cloud service stores data?** Cloud Firestore, a managed NoSQL document database.

**How is data protected?** Firebase Authentication identifies the signed-in user. Firestore Security Rules check the authenticated UID against the UID stored with each expense or budget.

**What is scalability?** Firebase provides managed infrastructure that can handle changing application demand without us provisioning a database server manually. Actual quotas and limits depend on the selected plan.

**What is the difference between local storage and Firestore?** Local browser storage is tied to one browser/device. Firestore stores records remotely and allows an authenticated user to access them from different devices.

## Important pricing note
This project is designed to use Firebase's no-cost Spark quotas for a small academic demonstration. Check the current Firebase pricing and quotas before enabling any paid services. Do not attach a billing account unless your team understands the possible charges.

## Team
- Devansh Saraswat — 1024180039
- Rushil Goel — 1024180032
- Sahajpreet Singh Bedi — 1024180061

Course: UCT512 — Cloud Computing
Faculty: Dr. Shivani Goswami, Assistant Professor

## Limitations / future scope
- Current authentication is email/password; password reset and profile management can be added.
- The project is designed for individual student accounts, not shared family wallets.
- Future enhancements: recurring expenses, CSV export, receipt upload, notifications and semester-wise reports.
