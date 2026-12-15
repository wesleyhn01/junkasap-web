# Quote form backend (Google Apps Script)

The quote form and the partner form send their data to a small Google Apps Script web app. For each request it:

1. Adds a row to a Google Sheet.
2. Saves the photos in a new Google Drive folder and puts the links in the row.
3. Emails you the details and the photo links.
4. Can also text you through Twilio. This is off until you turn it on.

Everything stays in your own Google account. Setup takes about 15 minutes.

## 1. Make the sheet and the folder

1. Create a new Google Sheet, for example "JunkASAP requests". Copy its ID from the URL. The ID is the long part between `/d/` and `/edit`.
2. Create a Google Drive folder, for example "JunkASAP photos". Copy its ID from the URL. The ID is the part after `/folders/`.

## 2. Add the script

1. Go to [script.google.com](https://script.google.com) and click **New project**. Name it "JunkASAP forms".
2. Delete the sample code and paste in everything from `Code.gs`.
3. Click **Project Settings** (the gear icon) and check **Show "appsscript.json" manifest file in editor**. Open `appsscript.json` in the editor and replace it with the file from this folder.
4. In **Project Settings > Script properties**, add:

   | Property | Value |
   | --- | --- |
   | `SHEET_ID` | The sheet ID from step 1 |
   | `DRIVE_FOLDER_ID` | The folder ID from step 1 |
   | `NOTIFY_EMAIL` | The email address that should get new requests |

5. Back in the editor, choose the `setup` function and click **Run**. Google will ask you to approve access to Sheets, Drive and email. Approve it. This also adds the header row to the sheet.

## 3. Publish it as a web app

1. Click **Deploy > New deployment**. Choose the type **Web app**.
2. Set **Execute as** to **Me** and **Who has access** to **Anyone**.
3. Click **Deploy** and copy the **Web app URL**. It ends in `/exec`.
4. Put the URL in your site's environment variables as `PUBLIC_QUOTE_ENDPOINT`:
   - Local: in a `.env` file (copy `.env.example`).
   - Netlify or Cloudflare Pages: in the site's environment variable settings. Then redeploy the site.

To check that it is running, open the URL in a browser. You should see `{"ok":true,...}`.

**When you change the code later:** use **Deploy > Manage deployments**, edit the existing deployment and pick **New version**. This keeps the same URL. A brand new deployment gets a new URL.

## 4. Test it

Fill out the form on your site with a few photos. Within a few seconds you should see a new row in the sheet, a new folder of photos in Drive, and an email.

If the form shows the "didn't go through" message:
- Check that `PUBLIC_QUOTE_ENDPOINT` is set and the site was rebuilt after you set it.
- In Apps Script, open **Executions** to see any errors.

## Spam protection

- A hidden field that people never see. Bots that fill it in get a normal reply, but nothing is saved.
- Requests sent less than 3 seconds after the page loaded are dropped. People can't fill out the form that fast.

## Text message alerts (Twilio, optional)

The `sendSmsAlert` function in `Code.gs` can text you when a new request comes in. It does nothing until you turn it on.

**Register for 10DLC first.** US carriers block or filter business texts from regular 10-digit numbers unless the sender is registered for A2P 10DLC. Register your business and an "account notifications" campaign in the Twilio console before you turn this on. Approval can take from a few days to a few weeks. There are small one-time and monthly fees.

To turn it on, add these script properties:

| Property | Value |
| --- | --- |
| `SMS_ENABLED` | `true` |
| `TWILIO_ACCOUNT_SID` | From the Twilio console |
| `TWILIO_AUTH_TOKEN` | From the Twilio console |
| `TWILIO_FROM` | Your Twilio number, like `+15715550100` |
| `SMS_TO` | Your cell number, like `+15715550123` |

If a text fails, the form still works and you still get the email.

## Privacy

The sheet and the photos are only in your Google account. Don't share the folder or the sheet publicly. Delete old requests from time to time, and delete a person's data if they ask. The site's privacy policy says you will.
