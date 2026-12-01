# SEA — Cloud Ocean Gateway

**SEA** is a local-first, privacy-focused unified cloud storage gateway for **Google Drive**, **OneDrive**, and **Dropbox**. Monitor storage quotas per account and in aggregate, browse files automatically categorized by type (**Videos, Photos, Documents, Applications, Archives & Others**), upload via drag-and-drop, organize folders, and transfer files across cloud accounts — all from your own machine.

---

## Key Features

- **Unified Ocean Capacity:** Track combined storage and per-account quotas across multiple Google Drive, OneDrive, and Dropbox accounts.
- **Smart Streams Categorization:** Automatically organizes files into Videos, Photos, Documents, Applications (`.dmg`, `.exe`, `.apk`, etc.), and Archives & Others via local SQLite indexing.
- **Direct Upload & Drag-and-Drop:** Drag files straight from Finder / Windows Explorer into any connected cloud folder or account.
- **Cross-Cloud Transfer:** Copy or Move files directly between accounts and providers using chunked 8 MB streaming (`openDownloadStream` -> resumable upload session).
- **Local Privacy & AES-256-GCM Vault:** Runs 100% locally on SQLite (`sea.db`). OAuth Client Secrets and access/refresh tokens are encrypted with `AES-256-GCM`, with an optional local passcode lock.
- **Bilingual UI (EN / ID):** Defaults to English with an instant English / Bahasa Indonesia toggle in **Settings & OAuth Keys**.
- **Update Notifier:** Built-in version checker in **Settings & OAuth Keys** for GitHub Releases (`umarsandifajar/sea`).
- **Web & Native Desktop (`.dmg` / `.exe`):** Run as a local web app or install directly as a desktop app on macOS and Windows.

---

## Option 1: Install Desktop App (`.dmg` / `.exe`)

Download the latest installer from the [GitHub Releases](https://github.com/umarsandifajar/sea/releases) page:
- **macOS (Apple Silicon):** `SEA-<version>-arm64.dmg`
- **macOS (Intel):** `SEA-<version>.dmg`
- **Windows (64-bit):** `SEA Setup <version>.exe`

> **First-launch note for unsigned open-source builds:**
> - **macOS:** Right-click `SEA.app` -> **Open** (or allow in *System Settings -> Privacy & Security -> Open Anyway*).
> - **Windows:** Click **More info -> Run anyway** on the Windows SmartScreen prompt.

Desktop database & encrypted keys are stored locally in your OS user directory:
- **macOS:** `~/Library/Application Support/SEA/data`
- **Windows:** `%APPDATA%\SEA\data`

---

## Option 2: Run from Source (1-Click or Terminal)

### 1-Click Launchers
- **macOS:** Double-click `Start SEA.command`
- **Windows:** Double-click `Start SEA.bat`

### Terminal Setup
```bash
git clone https://github.com/umarsandifajar/sea.git
cd sea
npm install
npm run build
npm run start
```
Open `http://localhost:3000` in your browser.

---

## Detailed OAuth Setup Guide (Google Drive, OneDrive, Dropbox)

Because **SEA** runs privately on your own computer without a central server, you create your own free OAuth credentials once and paste them into **Settings & OAuth Keys** inside SEA (no manual `.env` editing needed).

> **Important:** Make sure SEA is running on `http://localhost:3000` (port `3000` free from other dev servers when running the desktop app) so the Redirect URIs match exactly.

---

### 1. Google Drive Setup (Google Cloud Console)

1. Open [Google Cloud Console](https://console.cloud.google.com/) and sign in.
2. **Create a Project:**
   - Click the project selector at the top -> **New Project** -> name it `SEA` -> **Create**, then make sure that project is selected.
3. **Enable Google Drive API:**
   - Go to **APIs & Services -> Library** (or search `Google Drive API` in the top search bar).
   - Click **Google Drive API** -> click **Enable**.
4. **Configure Google Auth Platform (Consent & Test Users):**
   - In the left menu, open **Google Auth Platform** (or **APIs & Services -> OAuth consent screen**).
   - If you see **Get started** on Overview, complete the wizard (App name: `SEA`, User support email: your email, Audience: **External**).
   - Go to **Audience** in the left menu:
     - Confirm User type is **External** (do **not** click Publish App — keep it in **Testing** mode so it stays 100% free with up to 100 test accounts!).
     - Scroll down to **Test users** -> click **+ Add users**.
     - Add every Gmail address you want to connect to SEA (for example `yourname@gmail.com`) -> click **Save**.
       > *If you skip adding your email to Test users, Google will show `Error 403: access_denied` during login.*
5. **Create OAuth Client ID & Secret:**
   - Go to **Clients** (or **Credentials -> + Create Credentials -> OAuth client ID**).
   - Click **+ Create client**.
   - **Application type:** select **Web application**.
   - **Name:** `SEA Local`
   - Under **Authorized redirect URIs**, click **+ Add URI** and paste:
     ```text
     http://localhost:3000/api/auth/callback/gdrive
     ```
   - Click **Create**.
   - Copy the **Client ID** and **Client Secret** shown in the modal.
6. **Save & Connect in SEA:**
   - In SEA, go to **Settings & OAuth Keys** -> **Google Drive** card -> paste **Client ID** & **Client Secret** -> click **Save Key (GDrive)**.
   - Click **+ Connect Cloud** -> choose **GDrive** -> click **Authorize with GDrive**.
   - If Google shows *"Google hasn't verified this app"*, click **Continue** (this is normal for your own personal Testing app).

---

### 2. OneDrive Setup (Microsoft Entra / Azure Portal)

> **Prerequisite note:** Microsoft requires an Azure/Entra directory (tenant) to create new App Registrations. Plain personal `@hotmail.com`/`@outlook.com` accounts without a tenant will need to sign up for a free Azure tenant first before **New registration** is enabled.

1. Open [Microsoft Entra App Registrations](https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps/ApplicationsListBlade).
2. Click **+ New registration**:
   - **Name:** `SEA`
   - **Supported account types:** select **Accounts in any organizational directory (Any Microsoft Entra ID tenant - Multitenant) and personal Microsoft accounts (e.g. Skype, Xbox)**.
   - **Redirect URI:** select platform **Web** and enter:
     ```text
     http://localhost:3000/api/auth/callback/onedrive
     ```
   - Click **Register**.
3. **Copy Application (client) ID:**
   - On the **Overview** page, copy the **Application (client) ID** (this is your **Client ID** in SEA).
4. **Create Client Secret:**
   - In the left menu, open **Certificates & secrets** -> **Client secrets** tab -> click **+ New client secret**.
   - Add a description (e.g. `SEA`) and expiry -> click **Add**.
   - Immediately copy the **Value** column (not the Secret ID!) — this is your **Client Secret** in SEA.
5. **Add API Permissions:**
   - In the left menu, open **API permissions** -> **+ Add a permission** -> **Microsoft Graph** -> **Delegated permissions**.
   - Search and check:
     - `Files.ReadWrite.All`
     - `User.Read`
     - `offline_access`
   - Click **Add permissions**.
6. **Save & Connect in SEA:**
   - Paste **Client ID** and **Client Secret** into the **OneDrive** card in **Settings & OAuth Keys** -> click **Save Key (OneDrive)** -> click **+ Connect Cloud -> OneDrive -> Authorize with OneDrive**.

---

### 3. Dropbox Setup (Dropbox App Console)

1. Open [Dropbox App Console](https://www.dropbox.com/developers/apps) and click **Create app**.
2. Configure the new app:
   - **Choose an API:** `Scoped access`
   - **Choose the type of access you need:** `Full Dropbox`
   - **Name your app:** enter any unique name (e.g. `SEA-Gateway-Personal`) -> click **Create app**.
3. **Set Permissions (Important!):**
   - Open the **Permissions** tab at the top.
   - Check the following scopes:
     - `account_info.read`
     - `files.metadata.read`
     - `files.metadata.write`
     - `files.content.read`
     - `files.content.write`
   - Click the **Submit** button at the bottom of the Permissions page to save.
4. **Configure Redirect URI & Copy Keys:**
   - Switch to the **Settings** tab.
   - Under **OAuth 2 -> Redirect URIs**, paste:
     ```text
     http://localhost:3000/api/auth/callback/dropbox
     ```
     and click **Add** until it appears in the saved list.
   - *(Optional)* If you want to connect **other** Dropbox accounts besides the one that created the app, find **Development users** and click **Enable additional users** (free up to 500 users).
   - Scroll up to **App key** and **App secret** (click **Show** to reveal the secret):
     - **App key** = **Client ID** in SEA
     - **App secret** = **Client Secret** in SEA
5. **Save & Connect in SEA:**
   - Paste both into the **Dropbox** card in **Settings & OAuth Keys** -> click **Save Key (Dropbox)**.
   - Click **+ Connect Cloud** -> click the **Dropbox** tile -> make sure the button says **Authorize with Dropbox** -> click it and approve access.

---

## Building Desktop Installers Locally

```bash
# Build macOS .dmg (x64 & arm64)
npm run dist:mac

# Build Windows .exe (NSIS x64)
npm run dist:win
```
Output installers are generated in `dist/`.

### Automated GitHub Releases
Push a version tag to trigger [`.github/workflows/release.yml`](.github/workflows/release.yml), which builds `.dmg` (on `macos-latest`) and `.exe` (on `windows-latest`) and publishes them to GitHub Releases:
```bash
git tag v0.1.0
git push origin v0.1.0
```

---

## Support & Copyright

- **Author:** [@Copyright Fajar Umarsandi](http://sandiana.my.id)
- **Support / Traktir Kopi:** Click **Traktir Kopi** in the SEA top bar (QRIS or [PayPal](https://www.paypal.com/paypalme/sandianaremix)).
