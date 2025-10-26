const socket = io();

const GRID_SIZE = 10;
let currentPlayerId = null;
let canUpdate = true;
let restrictionTimer = null;
let selectedCell = null;
let historyData = [];
let isViewingHistory = false;

const gridElement = document.getElementById('grid');
const playerIdElement = document.getElementById('playerId');
const playerCountElement = document.getElementById('playerCount');
const statusMessageElement = document.getElementById('statusMessage');
const timerDisplayElement = document.getElementById('timerDisplay');
const modalElement = document.getElementById('modal');
const characterInput = document.getElementById('characterInput');
const historyPanel = document.getElementById('historyPanel');
const historyTimeline = document.getElementById('historyTimeline');
const historyBtn = document.getElementById('historyBtn');
const currentBtn = document.getElementById('currentBtn');

function initGrid() {
  gridElement.innerHTML = '';
  for(let row = 0; row < GRID_SIZE; row++) {
    for(let col = 0; col < GRID_SIZE; col++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.row = row;
      cell.dataset.col = col;
      
      cell.addEventListener('click', () => handleCellClick(row, col));
      
      gridElement.appendChild(cell);
    }
  }
}

function handleCellClick(row, col) {
  if(isViewingHistory) {
    return;
  }
  if(!canUpdate) {
    showStatus('You are currently restricted from updating', 'error');
    return;
  }
  selectedCell = { row: row, col: col };
  openModal();
}

function openModal() {
  modalElement.classList.remove('hidden');
  characterInput.value = '';
  characterInput.focus();
}

function closeModal() {
  modalElement.classList.add('hidden');
  selectedCell = null;
}

function submitCharacter() {
  const character = characterInput.value.trim();
  if(!character) {
    showStatus('Please enter a character', 'error');
    return;
  }
  if(selectedCell) {
    socket.emit('updateCell', {
      row: selectedCell.row,
      col: selectedCell.col,
      character: character
    });
    closeModal();
  }
}

function updateCell(row, col, character, playerId) {
  const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
  if(cell) {
    cell.textContent = character;
    if(playerId === currentPlayerId) {
      cell.classList.add('own-cell');
    } else {
      cell.classList.remove('own-cell');
    }
    cell.classList.add('updated');
    setTimeout(() => cell.classList.remove('updated'), 500);
  }
}

function loadGridState(gridState) {
  for(let row = 0; row < GRID_SIZE; row++) {
    for(let col = 0; col < GRID_SIZE; col++) {
      const cellData = gridState[row][col];
      if(cellData && cellData.character) {
        updateCell(row, col, cellData.character, cellData.playerId);
      }
    }
  }
}

function showStatus(message, type = 'info') {
  statusMessageElement.textContent = message;
  statusMessageElement.className = `status-message ${type}`;
  
  setTimeout(() => {
    statusMessageElement.textContent = '';
    statusMessageElement.className = 'status-message';
  }, 3000);
}

function startRestrictionTimer(seconds) {
  canUpdate = false;
  let remaining = seconds;
  timerDisplayElement.classList.remove('hidden');
  updateTimerDisplay(remaining);
  if(restrictionTimer) {
    clearInterval(restrictionTimer);
  }
  restrictionTimer = setInterval(() => {
    remaining--;
    updateTimerDisplay(remaining);
    if(remaining <= 0) {
      clearInterval(restrictionTimer);
      restrictionTimer = null;
      timerDisplayElement.classList.add('hidden');
      canUpdate = true;
      showStatus('You can now update the grid again', 'success');
    }
  }, 1000);
}

function updateTimerDisplay(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  timerDisplayElement.textContent = `Next update in: ${minutes}:${secs.toString().padStart(2, '0')}`;
}

function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const seconds = date.getSeconds().toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

function renderHistory(data) {
  historyTimeline.innerHTML = '';
  if(data.length === 0) {
    historyTimeline.innerHTML = '<p class="no-history">No updates yet</p>';
    return;
  }
  data.forEach((group, index) => {
    const groupElement = document.createElement('div');
    groupElement.className = 'history-group';
    
    const timestamp = document.createElement('div');
    timestamp.className = 'history-timestamp';
    timestamp.textContent = formatTimestamp(group.timestamp);
    
    const updates = document.createElement('div');
    updates.className = 'history-updates';
    
    group.updates.forEach(update => {
      const updateItem = document.createElement('div');
      updateItem.className = 'history-item';
      updateItem.textContent = `${update.playerId} updated [${update.row},${update.col}] to "${update.character}"`;
      updates.appendChild(updateItem);
    });
    
    const viewBtn = document.createElement('button');
    viewBtn.className = 'btn btn-small';
    viewBtn.textContent = 'View Grid';
    viewBtn.addEventListener('click', () => viewHistoricalState(group.gridSnapshot));
    
    groupElement.appendChild(timestamp);
    groupElement.appendChild(updates);
    groupElement.appendChild(viewBtn);
    
    historyTimeline.appendChild(groupElement);
  });
}

function viewHistoricalState(gridSnapshot) {
  isViewingHistory = true;
  currentBtn.classList.remove('hidden');
  gridElement.innerHTML = '';
  for(let row = 0; row < GRID_SIZE; row++) {
    for(let col = 0; col < GRID_SIZE; col++) {
      const cell = document.createElement('div');
      cell.className = 'cell historical';
      cell.dataset.row = row;
      cell.dataset.col = col;
      const cellData = gridSnapshot[row][col];
      if(cellData && cellData.character) {
        cell.textContent = cellData.character;
      }
      gridElement.appendChild(cell);
    }
  }
  historyPanel.classList.add('hidden');
}

function returnToCurrent() {
  isViewingHistory = false;
  currentBtn.classList.add('hidden');
  
  socket.emit('requestRestrictionStatus');
  
  initGrid();
  socket.emit('init');
}

socket.on('init', (data) => {
  currentPlayerId = data.playerId;
  canUpdate = data.canUpdate;
  playerIdElement.textContent = data.playerId;
  playerCountElement.textContent = data.playerCount;
  loadGridState(data.gridState);
  if(data.timeRemaining > 0) {
    startRestrictionTimer(data.timeRemaining);
  }
});

socket.on('cellUpdated', (data) => {
  if(!isViewingHistory) {
    updateCell(data.row, data.col, data.character, data.playerId);
  }
});

socket.on('playerCountUpdate', (count) => {
  playerCountElement.textContent = count;
});

socket.on('updateConfirmed', (data) => {
  showStatus('Update successful', 'success');
  startRestrictionTimer(data.timeRemaining);
});

socket.on('restrictionLifted', () => {
  if(restrictionTimer) {
    clearInterval(restrictionTimer);
    restrictionTimer = null;
  }
  timerDisplayElement.classList.add('hidden');
  canUpdate = true;
  showStatus('You can now update the grid again', 'success');
});

socket.on('restrictionStatus', (data) => {
  canUpdate = data.canUpdate;
  if(!data.canUpdate && data.timeRemaining > 0) {
    startRestrictionTimer(data.timeRemaining);
  }
});

socket.on('error', (data) => {
  showStatus(data.message, 'error');
  if(data.timeRemaining) {
    startRestrictionTimer(data.timeRemaining);
  }
});

socket.on('historyData', (data) => {
  historyData = data;
  renderHistory(data);
});

document.getElementById('submitBtn').addEventListener('click', submitCharacter);
document.getElementById('cancelBtn').addEventListener('click', closeModal);
document.getElementById('closeModalBtn').addEventListener('click', closeModal);

characterInput.addEventListener('keypress', (e) => {
  if(e.key === 'Enter') {
    submitCharacter();
  }
});

historyBtn.addEventListener('click', () => {
  socket.emit('getHistory');
  historyPanel.classList.remove('hidden');
});

document.getElementById('closeHistoryBtn').addEventListener('click', () => {
  historyPanel.classList.add('hidden');
});

currentBtn.addEventListener('click', returnToCurrent);

modalElement.addEventListener('click', (e) => {
  if(e.target === modalElement) {
    closeModal();
  }
});

initGrid();
