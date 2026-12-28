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
- **Private documents, such as SOPs:**
  1. In Drive, keep General access on **Restricted** and share the file as Viewer with the people who may
     read it. Sharing one folder with one Google Group is less work than naming people on every file.
  2. In the Documents tab, switch on **Private** and paste the link.
  3. In Settings, add the same people under **Readers of private documents**. Admins can already see them.

  The site protects the titles and links. Drive protects the file, so both lists matter: when someone
  leaves, remove them in both. In Drive's sharing settings you can stop viewers downloading, printing and
  copying, but nothing stops a screenshot, and there is no watermark.
- **Change history:** Settings shows who changed what. It covers changes made through the site, not those
  the project owner makes in the Firebase console.
- **Backup:** Settings, Download backup, once a month. The admin area reminds you. The free plan has no
  automatic backups. The file includes private titles and reader emails, so keep it private.
- **Own web address:** Hosting, Add custom domain. Then add the same address under Authentication,
  Settings, Authorized domains, or sign-in will not work there.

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
