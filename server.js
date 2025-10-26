const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

const PORT = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, 'public')));

const GRID_SIZE = 10;
const RESTRICTION_TIME = 60000;

let gridState = Array(GRID_SIZE).fill(null).map(() => Array(GRID_SIZE).fill(null).map(() => ({ character: '', playerId: null })));
let updateHistory = [];
let connectedPlayers = new Map();
let playerRestrictions = new Map();

function addToHistory(row, col, character, playerId, socketId) {
  const timestamp = Date.now();
  updateHistory.push({
    row: row,
    col: col,
    character: character,
    playerId: playerId,
    socketId: socketId,
    timestamp: timestamp,
    gridSnapshot: JSON.parse(JSON.stringify(gridState))
  });
}

function canPlayerUpdate(socketId) {
  if (!playerRestrictions.has(socketId)) {
    return true;
  }
  
  const restrictionEnd = playerRestrictions.get(socketId);
  const now = Date.now();
  
  if (now >= restrictionEnd) {
    playerRestrictions.delete(socketId);
    return true;
  }
  
  return false;
}

function setPlayerRestriction(socketId) {
  const restrictionEnd = Date.now() + RESTRICTION_TIME;
  playerRestrictions.set(socketId, restrictionEnd);
  
  setTimeout(() => {
    if (playerRestrictions.has(socketId)) {
      playerRestrictions.delete(socketId);
      io.to(socketId).emit('restrictionLifted');
    }
  }, RESTRICTION_TIME);
}

function getTimeRemaining(socketId) {
  if (!playerRestrictions.has(socketId)) {
    return 0;
  }
  
  const restrictionEnd = playerRestrictions.get(socketId);
  const remaining = Math.max(0, restrictionEnd - Date.now());
  return Math.ceil(remaining / 1000);
}

io.on('connection', (socket) => {
  const playerId = `Player-${Math.random().toString(36).substr(2, 6)}`;
  connectedPlayers.set(socket.id, { playerId: playerId, connectedAt: Date.now() });
  
  console.log(playerId + ' connected');
  
  socket.emit('init', {
    gridState: gridState,
    playerId: playerId,
    playerCount: connectedPlayers.size,
    canUpdate: canPlayerUpdate(socket.id),
    timeRemaining: getTimeRemaining(socket.id)
  });
  
  io.emit('playerCountUpdate', connectedPlayers.size);
  
  socket.on('updateCell', (data) => {
    const { row, col, character } = data;
    
    if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) {
      socket.emit('error', { message: 'Invalid cell coordinates' });
      return;
    }
    
    if (!character || character.length > 2) {
      socket.emit('error', { message: 'Please enter a valid Unicode character' });
      return;
    }
    
    if (!canPlayerUpdate(socket.id)) {
      const remaining = getTimeRemaining(socket.id);
      socket.emit('error', { 
        message: `You must wait ${remaining} seconds before updating again`,
        timeRemaining: remaining
      });
      return;
    }
    
    const playerInfo = connectedPlayers.get(socket.id);
    gridState[row][col] = {
      character: character,
      playerId: playerInfo.playerId
    };
    
    addToHistory(row, col, character, playerInfo.playerId, socket.id);
    setPlayerRestriction(socket.id);
    
    io.emit('cellUpdated', {
      row: row,
      col: col,
      character: character,
      playerId: playerInfo.playerId
    });
    
    socket.emit('updateConfirmed', {
      timeRemaining: RESTRICTION_TIME / 1000
    });
  });
  
  socket.on('getHistory', () => {
    const groupedHistory = groupHistoryBySecond(updateHistory);
    socket.emit('historyData', groupedHistory);
  });
  
  socket.on('requestRestrictionStatus', () => {
    socket.emit('restrictionStatus', {
      canUpdate: canPlayerUpdate(socket.id),
      timeRemaining: getTimeRemaining(socket.id)
    });
  });
  
  socket.on('disconnect', () => {
    const playerInfo = connectedPlayers.get(socket.id);
    if(playerInfo) {
      console.log(playerInfo.playerId + ' disconnected');
    }
    connectedPlayers.delete(socket.id);
    playerRestrictions.delete(socket.id);
    io.emit('playerCountUpdate', connectedPlayers.size);
  });
});

function groupHistoryBySecond(history) {
  const grouped = [];
  let currentGroup = [];
  let currentSecond = null;
  
  history.forEach((entry) => {
    const entrySecond = Math.floor(entry.timestamp / 1000);
    
    if (currentSecond === null || currentSecond === entrySecond) {
      currentSecond = entrySecond;
      currentGroup.push(entry);
    } else {
      if (currentGroup.length > 0) {
        grouped.push({
          timestamp: currentSecond * 1000,
          updates: currentGroup,
          gridSnapshot: currentGroup[currentGroup.length - 1].gridSnapshot
        });
      }
      currentGroup = [entry];
      currentSecond = entrySecond;
    }
  });
  
  if (currentGroup.length > 0) {
    grouped.push({
      timestamp: currentSecond * 1000,
      updates: currentGroup,
      gridSnapshot: currentGroup[currentGroup.length - 1].gridSnapshot
    });
  }
  
  return grouped;
}

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
