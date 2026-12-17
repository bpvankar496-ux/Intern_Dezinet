# Getting Started Guide (For Beginners)

Welcome to **PRJ-013 — AI Workflow Generation Engine**!
If you have never used Git or CIKSHA Git before, don't worry — just follow these steps in order from Step 1 to Step 7.

- **Repository:** `@dezinet/prj-013-ai-workflow-generation-engine`
- **Repository URL:** https://git.ciksha.com/@dezinet/prj-013-ai-workflow-generation-engine
- **Team Members:**
- Mahi singh thakur (Intern_2026600, @m7hiii)
- Peetani Bandhavi Rashmi (Intern_20261248, @bandhavi7)
- Bhoomika Vankar (Intern_2026712, @bhoomika)

---

## Step 1: Install Required Tools on Your Laptop

You need three free tools installed on your laptop:

1. **Git**
   - Download and install from: https://git-scm.com/downloads
   - During installation on Windows, keep all default options checked.
2. **Node.js (Version 24 or higher)**
   - Download and install the **LTS / Current (24+)** version from: https://nodejs.org
3. **CIKSHA CLI**
   - Open **Terminal** (Mac/Linux) or **Command Prompt / PowerShell** (Windows) and run:
     ```bash
     npm install -g @ciksha/cli
     ```
   - Check that it installed properly:
     ```bash
     ciksha --version
     ```

> **Tip:** Also tell Git your name and email once (use your CIKSHA name and email):
> ```bash
> git config --global user.name "Your Full Name"
> git config --global user.email "your-email@example.com"
> ```

---

## Step 2: Log In to CIKSHA Git Using CLI

Connect your laptop to your CIKSHA account:

```bash
ciksha auth login --web --configure-git
```

- This opens your browser to `sso.ciksha.com`. Sign in with your CIKSHA account.
- If the browser login doesn't open, use terminal login instead:
  ```bash
  ciksha auth login --sso --configure-git
  ```
- Verify you are logged in:
  ```bash
  ciksha auth status
  ```

---

## Step 3: Create a Folder & Download (Clone) This Project

1. Create a folder on your laptop for your project (for example, inside `Documents`):
   ```bash
   mkdir ciksha-projects
   cd ciksha-projects
   ```
2. Download (clone) this repository into that folder:
   ```bash
   ciksha repo clone @dezinet/prj-013-ai-workflow-generation-engine
   ```
3. Go inside the downloaded project folder:
   ```bash
   cd prj-013-ai-workflow-generation-engine
   ```

Now you have the full project on your laptop! Open this folder in **VS Code** (or your favorite code editor).

---

## Step 4: Create Your Own Working Branch (Very Important!)

**Important Rule:** Nobody pushes code directly to the `main` branch. Always create your own branch before editing any files.

Run this command to create and switch to a new branch (give it a short name describing what you are working on):

```bash
git checkout -b feat/initial-setup
```

*(Next time you start a new task, switch to `main` first, pull the latest code, and create a new branch like `feat/login-page` or `fix/api-bug`.)*

---

## Step 5: Write Code, Save, and Push Regularly

As you work on your project:

1. **Check what files you changed:**
   ```bash
   git status
   ```
2. **Stage your changes (prepare them to be saved):**
   ```bash
   git add .
   ```
3. **Commit your changes (save a snapshot with a clear message):**
   ```bash
   git commit -m "Describe what you built or fixed"
   ```
4. **Push your branch to CIKSHA Git:**
   ```bash
   git push -u origin feat/initial-setup
   ```
   *(Replace `feat/initial-setup` with your current branch name. After the first push on a branch, you can simply run `git push`.)*

---

## Step 6: Create a Pull Request (Submit Your Work)

Once your feature or task is ready on your branch, create a **Pull Request (PR)** so the project owner (`@dezinet`) or your team can review and merge it into `main`:

```bash
ciksha pr create --title "Short title of your work" --head feat/initial-setup --base main --body "What I added or changed"
```

You can also view and manage your Pull Request on the web at:
https://git.ciksha.com/@dezinet/prj-013-ai-workflow-generation-engine/pulls

---

## Step 7: Get Latest Team Updates Every Day

Before starting work each day, get the latest code from `main`:

```bash
git checkout main
git pull origin main
```

Then switch back to your working branch (or create a new branch for your next task):

```bash
git checkout -b feat/next-task
```

---

## Quick Command Cheat Sheet

| What you want to do | Command |
| :--- | :--- |
| Check login status | `ciksha auth status` |
| Download repo | `ciksha repo clone @dezinet/prj-013-ai-workflow-generation-engine` |
| Create & switch to branch | `git checkout -b feat/my-task` |
| See changed files | `git status` |
| Save changes locally | `git add .` then `git commit -m "message"` |
| Upload branch to CIKSHA Git | `git push -u origin feat/my-task` |
| Open Pull Request | `ciksha pr create --title "..." --head feat/my-task --base main` |
| Download latest `main` | `git checkout main` then `git pull origin main` |
