const API_URL = 'http://localhost:5000';

let selectedFile = null;
let selectedMode = 'reference';

// DOM Elements
const fileInput = document.getElementById('imageInput');
const uploadBox = document.getElementById('uploadBox');
const measureBtn = document.getElementById('measureBtn');
const resultSection = document.getElementById('resultSection');
const resultContent = document.getElementById('resultContent');
const previewContainer = document.getElementById('previewContainer');

// Mode selection
document.querySelectorAll('input[name="mode"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
        selectedMode = e.target.value;
        console.log(`Mode changed to: ${selectedMode}`);
    });
});

// File upload handler
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        selectedFile = file;
        measureBtn.disabled = false;
        
        // Preview the image
        const reader = new FileReader();
        reader.onload = (event) => {
            previewContainer.innerHTML = `<img src="${event.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(file);
    }
});

// Drag and drop
uploadBox.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadBox.style.borderColor = '#2b6cb0';
});

uploadBox.addEventListener('dragleave', () => {
    uploadBox.style.borderColor = '#cbd5e0';
});

uploadBox.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadBox.style.borderColor = '#cbd5e0';
    if (e.dataTransfer.files.length) {
        fileInput.files = e.dataTransfer.files;
        fileInput.dispatchEvent(new Event('change'));
    }
});

// Measure button
measureBtn.addEventListener('click', async () => {
    if (!selectedFile) return;

    measureBtn.disabled = true;
    measureBtn.textContent = 'Measuring...';

    const formData = new FormData();
    formData.append('image', selectedFile);
    formData.append('mode', selectedMode);

    try {
        const response = await fetch(`${API_URL}/measure`, {
            method: 'POST',
            body: formData
        });

        const data = await response.json();
        displayResult(data);
    } catch (error) {
        console.error('Error:', error);
        resultContent.innerHTML = `<p style="color:red;">Error: Could not connect to server. Make sure Flask is running.</p>`;
    } finally {
        measureBtn.disabled = false;
        measureBtn.textContent = 'Measure';
    }
});

function displayResult(data) {
    resultSection.style.display = 'block';
    
    if (data.error) {
        resultContent.innerHTML = `<p style="color:red;">❌ ${data.error}</p>`;
        return;
    }

    let html = '<div class="result-card">';
    
    if (data.width_cm) {
        html += `
            <div class="result-item">
                <div class="label">Width</div>
                <div class="value">${data.width_cm} cm</div>
            </div>
        `;
    }
    
    if (data.height_cm) {
        html += `
            <div class="result-item">
                <div class="label">Height</div>
                <div class="value">${data.height_cm} cm</div>
            </div>
        `;
    }
    
    if (data.confidence !== undefined) {
        html += `
            <div class="result-item">
                <div class="label">Confidence</div>
                <div class="value">${(data.confidence * 100).toFixed(1)}%</div>
            </div>
        `;
    }
    
    if (data.mode) {
        html += `
            <div class="result-item">
                <div class="label">Mode</div>
                <div class="value">${data.mode}</div>
            </div>
        `;
    }
    
    html += '</div>';
    
    if (data.pixels_per_metric) {
        html += `<p style="font-size:0.8rem;color:#718096;text-align:center;margin-top:10px;">
            Pixels per cm: ${data.pixels_per_metric}
        </p>`;
    }
    
    resultContent.innerHTML = html;
}

// Health check
async function checkHealth() {
    try {
        const response = await fetch(`${API_URL}/health`);
        const data = await response.json();
        console.log('Server status:', data);
    } catch (error) {
        console.warn('Server not running. Start Flask with: python server/app.py');
    }
}

checkHealth();
console.log('📏 Vernier frontend loaded. Start Flask server on port 5000.');