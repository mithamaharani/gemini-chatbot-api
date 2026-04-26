const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

let conversationHistory = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  appendMessage('user', userMessage);
  input.value = '';
  input.disabled = true;

  // Add user message to conversation history
  conversationHistory.push({ role: 'user', text: userMessage });

  // Show loading indicator
  const loadingId = appendLoadingMessage();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ conversation: conversationHistory }),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();
    let botMessage = data.result;
    botMessage = formatResponse(botMessage);

    // Remove loading message and add actual response
    chatBox.removeChild(loadingId);
    appendMessage('bot', botMessage);

    // Add bot response to conversation history
    conversationHistory.push({ role: 'model', text: botMessage });
  } catch (error) {
    // Remove loading message and show error
    chatBox.removeChild(loadingId);
    appendMessage('bot', `Error: ${error.message}`);
  } finally {
    input.disabled = false;
    input.focus();
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text;
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

function appendLoadingMessage() {
  const loadingDiv = document.createElement('div');
  loadingDiv.classList.add('message', 'bot', 'loading-message');
  loadingDiv.innerHTML = '<span class="loader"></span>';
  chatBox.appendChild(loadingDiv);
  chatBox.scrollTop = chatBox.scrollHeight;
  return loadingDiv;
}

function formatResponse(text) {
  // Remove markdown bold (**text**)
  text = text.replace(/\*\*(.+?)\*\*/g, '$1');
  
  // Remove markdown italic but keep text (*text*)
  text = text.replace(/\*(.+?)\*/g, '$1');
  
  // Remove markdown underline (__text__)
  text = text.replace(/__(.+?)__/g, '$1');
  
  // Remove markdown headers (### text -> text)
  text = text.replace(/^#+\s+/gm, '');
  
  // Clean up markdown code blocks
  text = text.replace(/```[\s\S]*?```/g, '');
  text = text.replace(/`([^`]+)`/g, '$1');
  
  // Process lines for better formatting
  const lines = text.split('\n');
  const formattedLines = [];
  
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const trimmed = line.trim();
    
    // Skip empty lines but preserve paragraph breaks
    if (!trimmed) {
      if (formattedLines.length > 0 && formattedLines[formattedLines.length - 1] !== '') {
        formattedLines.push('');
      }
      continue;
    }
    
    // Count leading spaces to determine indent level
    const leadingSpaces = line.search(/\S/);
    let indentLevel = Math.floor(leadingSpaces / 2);
    
    // Handle bullet points
    if (trimmed.startsWith('*')) {
      const content = trimmed.substring(1).trim();
      const indent = '  '.repeat(indentLevel);
      formattedLines.push(indent + '• ' + content);
    } else if (trimmed.startsWith('-')) {
      const content = trimmed.substring(1).trim();
      const indent = '  '.repeat(indentLevel);
      formattedLines.push(indent + '• ' + content);
    } else {
      // Regular text - preserve some indentation
      const indent = '  '.repeat(Math.max(0, indentLevel - 1));
      formattedLines.push(indent + trimmed);
    }
  }
  
  // Join with newlines
  text = formattedLines.join('\n');
  
  // Clean up multiple consecutive empty lines
  text = text.replace(/\n\n\n+/g, '\n\n');
  
  return text.trim();
}
