const chatWindow = document.getElementById('chat-window');
const promptInput = document.getElementById('prompt-input');
const sendBtn = document.getElementById('send-btn');
const filePreviews = document.getElementById('file-previews');

// File inputs
const inputImage = document.getElementById('input-image');
const inputDoc = document.getElementById('input-document');
const inputAudio = document.getElementById('input-audio');

let selectedFile = null;
let activeType = 'text'; // 'text', 'image', 'document', 'audio'

function appendMessage(role, text) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `flex gap-4 ${role === 'user' ? 'flex-row-reverse' : ''}`;
    
    const avatar = role === 'user' ? 'ME' : 'AI';
    const avatarClass = role === 'user' ? 'bg-purple-600' : 'bg-indigo-600';
    const bubbleClass = role === 'user' ? 'bg-indigo-600 rounded-tr-none' : 'bg-white/5 rounded-tl-none border border-white/10';

    msgDiv.innerHTML = `
        <div class="w-10 h-10 rounded-full ${avatarClass} flex items-center justify-center shrink-0 text-xs font-bold">${avatar}</div>
        <div class="${bubbleClass} p-4 rounded-2xl max-w-[80%]">
            <p class="text-sm leading-relaxed">${text.replace(/\n/g, '<br>')}</p>
        </div>
    `;
    chatWindow.appendChild(msgDiv);
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

function handleFileSelect(event, type) {
    const file = event.target.files[0];
    if (!file) return;

    selectedFile = file;
    activeType = type;

    // Show preview
    filePreviews.innerHTML = `
        <div class="flex items-center gap-2 bg-indigo-500/20 border border-indigo-500/30 px-3 py-1.5 rounded-xl text-xs">
            <span class="uppercase font-bold text-[10px] opacity-70">${type}:</span>
            <span class="truncate max-w-[150px]">${file.name}</span>
            <button onclick="clearFile()" class="hover:text-red-400 ml-1">✕</button>
        </div>
    `;
    filePreviews.classList.remove('hidden');
}

function clearFile() {
    selectedFile = null;
    activeType = 'text';
    filePreviews.classList.add('hidden');
    inputImage.value = '';
    inputDoc.value = '';
    inputAudio.value = '';
}

inputImage.onchange = (e) => handleFileSelect(e, 'image');
inputDoc.onchange = (e) => handleFileSelect(e, 'document');
inputAudio.onchange = (e) => handleFileSelect(e, 'audio');

async function handleSendMessage() {
    const prompt = promptInput.value.trim();
    if (!prompt && !selectedFile) return;

    appendMessage('user', prompt || `[Sent ${activeType}]`);
    promptInput.value = '';
    const tempBtnContent = sendBtn.innerHTML;
    sendBtn.disabled = true;
    sendBtn.innerHTML = '...';

    const formData = new FormData();
    formData.append('prompt', prompt);

    let endpoint = '/generate-text';
    let body = JSON.stringify({ prompt });
    let headers = { 'Content-Type': 'application/json' };

    if (selectedFile) {
        formData.append(activeType === 'image' ? 'image' : (activeType === 'document' ? 'document' : 'audio'), selectedFile);
        endpoint = activeType === 'image' ? '/generate-from-image' : (activeType === 'document' ? '/generate-from-document' : '/generate-from-audio');
        body = formData;
        headers = {}; // Let browser set multipart boundary
    }

    // Menunjukkan indikator loading
    const loadingId = 'loading-' + Date.now();
    const loadingDiv = document.createElement('div');
    loadingDiv.id = loadingId;
    loadingDiv.className = 'flex gap-4 animate-pulse';
    loadingDiv.innerHTML = `
        <div class="w-10 h-10 rounded-full bg-indigo-600/50 flex items-center justify-center shrink-0 text-xs font-bold italic">...</div>
        <div class="bg-white/5 p-4 rounded-2xl rounded-tl-none border border-white/10 text-gray-400 text-sm">
            Study Buddy sedang berpikir...
        </div>
    `;
    chatWindow.appendChild(loadingDiv);
    chatWindow.scrollTop = chatWindow.scrollHeight;

    try {
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: headers,
            body: body
        });
        const data = await response.json();
        
        // Hapus indikator loading
        document.getElementById(loadingId).remove();

        if (data.result) {
            appendMessage('ai', data.result);
        } else if (data.message) {
            appendMessage('ai', `Error: ${data.message}`);
        }
    } catch (error) {
        document.getElementById(loadingId).remove();
        appendMessage('ai', 'Maaf, terjadi kesalahan koneksi ke server.');
    } finally {
        sendBtn.disabled = false;
        sendBtn.innerHTML = tempBtnContent;
        clearFile();
    }
}

sendBtn.onclick = handleSendMessage;
promptInput.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
    }
};
