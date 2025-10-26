# Multiplayer Grid Application

A real-time multiplayer web application where players can collaboratively update a shared 10x10 grid with Unicode characters.

## Features

- **Real-time Grid Updates**: All connected players see updates instantly
- **Player Tracking**: View the number of currently online players
- **Timed Restrictions**: Players have a 1-minute cooldown after submitting a character
- **Historical Updates**: Browse through all previous grid updates grouped by timestamp
- **Time Travel**: View the grid state at any point in history
- **Responsive Design**: Works on desktop and mobile devices

## Requirements

- Node.js (v14 or higher)
- npm (v6 or higher)

## Installation

1. Install dependencies:
```
npm install
```

## Running the Application

Start the server:
```
npm start
```

The application will be available at `http://localhost:3000`

## Usage

1. Open the application in your browser
2. Click any cell in the 10x10 grid
3. Enter a Unicode character (1-2 characters)
4. Submit your update
5. Wait 60 seconds before you can update again
6. View other players' updates in real-time
7. Use the "View History" button to see all past updates

## Technical Architecture

### Backend (server.js)
- Express.js server for serving static files
- Socket.io for WebSocket connections
- In-memory storage for grid state and player tracking
- Automatic restriction management with timers

### Frontend
- Pure JavaScript (no frameworks)
- Socket.io client for real-time communication
- DOM manipulation for grid rendering
- Event-driven architecture

## How It Works

1. **Connection**: When a player connects, they receive a unique ID and the current grid state
2. **Updates**: Players can click cells and submit Unicode characters
3. **Restrictions**: After submitting, players are restricted for 60 seconds
4. **Broadcasting**: All updates are broadcast to connected players in real-time
5. **History**: Server maintains a complete history of updates with timestamps
6. **Grouping**: Updates made within the same second are grouped together

## Project Structure

```
eviev project/
├── server.js              # Backend server
├── package.json           # Dependencies
├── .gitignore            # Git ignore rules
└── public/
    ├── index.html        # Main HTML file
    ├── app.js            # Frontend JavaScript
    └── styles.css        # Application styles
```

## Testing with Multiple Players

To test multiplayer functionality:

1. Start the server
2. Open `http://localhost:3000` in multiple browser windows or tabs
3. Each window represents a different player
4. Make updates from different windows and observe real-time synchronization

## Port Configuration

The application runs on port 3000 by default. To change the port, set the PORT environment variable:

```
set PORT=8080
npm start
```

## Browser Compatibility

- Chrome (recommended)
- Firefox
- Safari
- Edge

All modern browsers with WebSocket support are compatible.

## Deployment

This application can be deployed to various platforms. Here are the recommended options:

### Option 1: Render (Recommended)

1. Create an account at [render.com](https://render.com)
2. Click "New +" and select "Web Service"
3. Connect your GitHub repository
4. Render will auto-detect the configuration from `render.yaml`
5. Click "Create Web Service"
6. Your app will be live at `https://your-app-name.onrender.com`

### Option 2: Railway

1. Create an account at [railway.app](https://railway.app)
2. Click "New Project" → "Deploy from GitHub repo"
3. Select your repository
4. Railway will automatically detect Node.js and deploy
5. Your app will be live with a generated URL

### Option 3: Heroku

1. Install Heroku CLI: `npm install -g heroku`
2. Login: `heroku login`
3. Create app: `heroku create your-app-name`
4. Deploy: `git push heroku main`
5. Open: `heroku open`

### Option 4: Manual VPS Deployment

If deploying to a VPS (DigitalOcean, AWS, etc.):

```bash
# SSH into your server
ssh user@your-server-ip

# Clone repository
git clone your-repo-url
cd multiplayer-grid-app

# Install dependencies
npm install

# Install PM2 for process management
npm install -g pm2

# Start the application
pm2 start server.js --name "grid-app"

# Save PM2 configuration
pm2 save
pm2 startup
```

### Environment Variables

No environment variables are required for basic deployment. The app uses port 3000 by default, but will use `process.env.PORT` if available (which most platforms set automatically).

## Live Demo

Once deployed, share the URL with others to test the multiplayer features!

## Development Tools Used

During development, I used GitHub Copilot for code completion suggestions and occasional syntax help. The core architecture, logic implementation, and problem-solving approaches are my own work. AI assistance was primarily used for:
- Autocomplete suggestions while typing
- Quick syntax lookups for Socket.io methods
- Boilerplate code generation for repetitive patterns

All major design decisions, feature implementations, and debugging were done independently.
