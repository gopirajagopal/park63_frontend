# Put the Park63 site online

The site runs on one Google Firebase project, on the free Spark plan. No card is needed. Use the same
steps later to move it to the association's Google account.

## 1. Create the project

1. Open https://console.firebase.google.com and sign in.
2. Create a project, for example "Park63 site". Turn Google Analytics off.
3. Note the **project ID** under Project settings. It looks like `park63-site-1a2b3`.

## 2. Create the database

1. Open **Firestore** in the left menu and choose **Create database**.
2. Edition: **Standard**. Database ID: leave as `(default)`.
3. Location: **asia-south1 (Mumbai)**. This cannot be changed later.
4. Rules: **production mode**.

## 3. Switch on Google sign-in

1. Open **Authentication**, then the **Sign-in method** tab.
2. Choose **Google**, switch it on, pick your email as the support email and save.

## 4. Deploy

1. Open https://shell.cloud.google.com with the same Google account.
2. Paste this, with your own project ID at the end:

   ```
   git clone -b claude/project-thread-de0sxe https://github.com/raghulgurusamy/park63_frontend.git park63
   cd park63 && ./scripts/deploy.sh YOUR_PROJECT_ID
   ```

3. Click **Authorize** if asked. Press Enter to make yourself the first admin.

The script builds the site, puts it online, then checks it. It ends with the web address.

To deploy a later version: `cd ~/park63 && git pull && ./scripts/deploy.sh YOUR_PROJECT_ID`

To undo a bad release: Firebase, **Hosting**, release history, **Roll back**. This does not undo database rules.

## Running it

- **Contact details and admins:** the site's Settings tab.
- **Public documents:** upload to Google Drive, share as "Anyone with the link, Viewer", paste the link in
  the Documents tab.
- **PDF notices:** in the Announcements tab, choose a PDF of up to 10 pages under **Photo or PDF**. The site saves
  a picture of each page, not the PDF itself, so links inside it can't be tapped. Longer files go under Documents.
- **Private documents:**
  1. In Drive, set General access to **Anyone with the link, Viewer**, and turn off download, print and copy
     for viewers.
  2. In the Documents tab, switch on **Private** and paste the link.

  Anyone with a Google account can sign in and see these, not only residents. The site hides the link until
  they sign in, but someone who has the link can pass it on, and it then opens without a sign-in. Nothing
  stops a screenshot. Keep confidential files, such as contracts, off the site.
- **Community rules in "Ask Park63":** Admin, Rules, load the rules file. Loading a new file replaces all rules.
  The chat also finds notices, upcoming events and public documents. It never sees private documents.
- **Change history:** Settings shows who changed what. It covers changes made through the site, not those
  the project owner makes in the Firebase console.
- **Backup:** Settings, Download backup, once a month. The admin area reminds you. The free plan has no
  automatic backups. The file includes private document links, so keep it private.
- **Own web address:** Hosting, Add custom domain. Then add the same address under Authentication,
  Settings, Authorized domains, or sign-in will not work there.

## AI answers (optional)

Without this, "Ask Park63" shows the rules closest to the question. With it, Google's Gemini writes a direct
answer. It works on the free plan, with a daily limit that Google sets per project. When the limit is
reached, the chat goes back to showing the closest rules.

1. In Firebase, open **AI Logic**, choose **Get started** and pick the **Gemini Developer API**.
2. In https://console.cloud.google.com, with the same project, open **reCAPTCHA** and create a **website** key
   (score-based, no checkbox). Add the site's address, `YOUR_PROJECT_ID.web.app`, as the domain. Copy the key.
3. In Firebase, open **App Check**, then **Apps**, choose the web app and register it with
   **reCAPTCHA Enterprise** and the same key.
4. In the site: Admin, Rules, **AI answers**. Paste the key, switch it on and save. Then ask a question.

On the free plan Google may use questions and answers to improve its products. The chat tells people so. If you
add your own web address later, add it to the reCAPTCHA key too. Menu names were not checked in the console.

## Free limits

| What | Free limit | When it is passed |
| --- | --- | --- |
| Visits | 10 GB of downloads a month | Google can switch the site off until next month |
| Database | 50,000 reads and 20,000 writes a day, 1 GB stored | Pages show "free daily limit" until the next day |
| Photos | 10 GB a month sent from the database | The database can stop sending data until next month |

Opening the home page uses about 10 reads, plus one for each photo. Each photo is about 0.1 MB and is kept
on the visitor's device after the first visit. Limits checked in December 2026:
https://firebase.google.com/pricing

## Moving to the association's account

1. Download a backup from Settings.
2. Sign in to the association's Google account and repeat steps 1 to 4.
3. Sign in to the new site, restore the backup in Settings and add the other admins.
4. Copy the Google Drive files to the association's Drive and update the links.
