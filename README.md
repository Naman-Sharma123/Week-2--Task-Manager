# Week 2 — Interactive Task Manager

A feature-rich task manager built with **vanilla JavaScript** (ES modules), **HTML**, and **CSS**. Tasks are stored in the browser with **localStorage**.

**Repository:** [Week-2--Task-Manager](https://github.com/Naman-Sharma123/Week-2--Task-Manager)

```text
├── index.html
├── css/
│   ├── style.css    # Layout, components, animations
│   └── theme.css    # Design tokens, light/dark variables
├── js/
│   ├── app.js       # TaskManager: events, CRUD, drag-and-drop
│   ├── storage.js   # localStorage + import/export backup
│   ├── ui.js        # List rendering, stats panel, toasts
│   └── utils.js     # Task helpers, filter, escapeHtml
├── README.md
└── .gitignore
```

## Features

- Add, edit (double-click text or pencil button), delete tasks  
- Mark complete / incomplete  
- Filter: All, Active, Completed  
- Search, due dates, priorities  
- Drag-and-drop reorder (All filter, empty search)  
- Dark / light theme  
- Statistics and simple analytics (completion rate, overdue, high-priority active)  
- JSON backup export / import  

## How to run

This app uses **ES modules** (`type="module"`). Open `index.html` through a **local HTTP server** (not `file://`) so imports resolve correctly.

Examples:

```bash
# Python 3
python -m http.server 8080

# Node (npx)
npx serve .
```

Then visit `http://localhost:8080` (or the URL your tool prints).

## How to use

1. Enter a task and press **Enter** or click **Add task**.  
2. Click the **checkbox** to toggle complete.  
3. Click **Delete** to remove a task.  
4. **Double-click** the task text (or click **✎**) to edit.  
5. Use **All / Active / Completed** to filter.  
6. Use **Export backup** / **Import backup** for JSON files.  

## Push to GitHub

If this folder is not yet a git repo:

```bash
git init
git add .
git commit -m "Initial commit: Interactive Task Manager"
git branch -M main
git remote add origin https://github.com/Naman-Sharma123/Week-2--Task-Manager.git
git push -u origin main
```

Use a [personal access token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens) or SSH if GitHub prompts for credentials.
