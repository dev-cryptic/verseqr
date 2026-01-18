let logoFile = null;

// Handle logo upload
function handleLogoUpload(event) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
        logoFile = file;
    } else {
        alert('Please upload a valid image file for the logo.');
    }
}

// Tab switching
function openTab(tab) {
    const sections = document.querySelectorAll('.form-section');
    const buttons = document.querySelectorAll('.tab-button');

    sections.forEach(section => section.classList.remove('active'));
    buttons.forEach(button => button.classList.remove('active'));

    document.getElementById(tab).classList.add('active');
    document.querySelector(`.tab-button[onclick="openTab('${tab}')"]`).classList.add('active');
}

// MAIN QR GENERATION FUNCTION
function generateQRCode(type) {

    const preview = document.getElementById('code-preview');
    preview.innerHTML = '';

    let data = '';

    if (type === 'url') {
        data = document.getElementById('url-input').value.trim();
        if (!data) {
            alert('Please enter a URL.');
            return;
        }

    } else if (type === 'text') {
        data = document.getElementById('text-input').value.trim();
        if (!data) {
            alert('Please enter some text.');
            return;
        }

    } else if (type === 'upi') {
        const upiId = document.getElementById('upi-id').value.trim();
        if (!upiId) {
            alert('Please enter a valid UPI ID.');
            return;
        }
        data = `upi://pay?pa=${upiId}`;

    } else if (type === 'email') {
        const email = document.getElementById('email-address').value.trim();
        const subject = document.getElementById('email-subject').value.trim();
        if (!email || !subject) {
            alert('Please enter both email address and subject.');
            return;
        }
        data = `mailto:${email}?subject=${encodeURIComponent(subject)}`;

    } else if (type === 'sms') {
        const number = document.getElementById('sms-number').value.trim();
        const message = document.getElementById('sms-message').value.trim();

        if (!number || !message) {
            alert('Please enter both phone number and message.');
            return;
        }
        data = `sms:${number}?body=${encodeURIComponent(message)}`;

    } else if (type === 'wifi') {
        const ssid = document.getElementById('wifi-ssid').value.trim();
        const password = document.getElementById('wifi-password').value.trim();
        const security = document.getElementById('wifi-security').value;

        if (!ssid || !password) {
            alert('Please enter both Wi-Fi SSID and password.');
            return;
        }

        data = `WIFI:T:${security};S:${ssid};P:${password};;`;

    }

    // ===== IMAGE QR PART (FIXED) =====

    else if (type === 'image') {

        const url = document.getElementById('image-link').value.trim();
        const bgFile = document.getElementById('image-file').files[0];

        const bitSize = document.getElementById('radiusSize').value;
        const correction = document.getElementById('errorCorrection').value;

        if (!url) {
            alert("Please enter a URL for the QR code.");
            return;
        }

        if (!bgFile) {
            alert("Please upload a background image.");
            return;
        }

        const reader = new FileReader();

        reader.onload = function (e) {
            createEmbeddedQR(url, e.target.result, bitSize, correction);
        };

        reader.readAsDataURL(bgFile);

        return;
    }

    createNormalQR(data);
}

// NORMAL QR CREATION (OTHER TYPES)
function createNormalQR(data) {

    const foregroundColor = document.getElementById('qr-foreground').value;
    const backgroundColor = document.getElementById('qr-background').value;

    const sizeMode = document.getElementById('qr-size').value;
    const qrSize = sizeMode === "4k" ? 4000 : 800;

    QRCode.toCanvas(data, {
        width: qrSize,
        margin: 2,
        color: {
            dark: foregroundColor,
            light: backgroundColor,
        },
    }, function(error, canvas) {
        if (error) {
            alert("Error generating QR code: " + error);
        } else {
            applyLogoAndPreview(canvas);
        }
    });
}

// Helper for position markers
function isSafeBit(i, j, QRLength) {

    let lowerLimit = 7;
    let upperLimit = QRLength - 8;

    if (i < lowerLimit && j < lowerLimit) return false;
    if (i > upperLimit && j < lowerLimit) return false;
    if (i < lowerLimit && j > upperLimit) return false;

    return true;
}

// ===== MAIN EMBEDDED IMAGE QR FUNCTION =====
function createEmbeddedQR(url, bgImageData, bitSize, correctionLevel) {

    let level = QRCode.CorrectLevel.L;

    if (correctionLevel === "2") level = QRCode.CorrectLevel.M;
    if (correctionLevel === "3") level = QRCode.CorrectLevel.H;

    const tempQR = new QRCode(document.createElement("div"), {
        width: 256,
        height: 256,
        correctLevel: level
    });

    tempQR.makeCode(url);

    const QRMatrix = tempQR._oQRCode.modules;
    const QRLength = QRMatrix.length;

    const sizeMode = document.getElementById('qr-size').value;
    const finalSize = sizeMode === "4k" ? 2000 : 900;

    const canvas = document.createElement("canvas");
    canvas.width = finalSize;
    canvas.height = finalSize;

    const ctx = canvas.getContext("2d");

    const bg = new Image();

    bg.onload = function () {

        ctx.drawImage(bg, 0, 0, finalSize, finalSize);

        const border = 4;
        const usableSize = finalSize * 0.9;

        const bitLength = usableSize / (QRLength + border * 2);

        const radiusRatio = parseInt(bitSize) / 200;

        const offset = (finalSize - usableSize) / 2;

        for (let i = 0; i < QRLength; i++) {
            for (let j = 0; j < QRLength; j++) {

                if (QRMatrix[i][j]) {

                    const x = offset + (j + border) * bitLength;
                    const y = offset + (i + border) * bitLength;

                    const centerX = x + bitLength / 2;
                    const centerY = y + bitLength / 2;

                    let r = bitLength * radiusRatio;

                    if (!isSafeBit(i, j, QRLength)) {
                        r = bitLength * 0.5;
                    }

                    ctx.fillStyle = "#000000";

                    ctx.fillRect(
                        centerX - r,
                        centerY - r,
                        r * 2,
                        r * 2
                    );
                }
            }
        }

        applyLogoAndPreview(canvas);
    };

    bg.src = bgImageData;
}

// APPLY LOGO
function applyLogoAndPreview(canvas) {

    if (logoFile) {

        const ctx = canvas.getContext('2d');
        const logo = new Image();

        logo.onload = function() {

            const size = canvas.width / 5;
            const x = (canvas.width - size) / 2;
            const y = (canvas.height - size) / 2;

            ctx.fillStyle = "#ffffff";
            ctx.fillRect(x - 20, y - 20, size + 40, size + 40);

            ctx.drawImage(logo, x, y, size, size);

            previewQRCode(canvas);
        };

        logo.src = URL.createObjectURL(logoFile);

    } else {
        previewQRCode(canvas);
    }
}

// PREVIEW
function previewQRCode(canvas) {

    const previewCanvas = document.createElement('canvas');
    const ctx = previewCanvas.getContext('2d');

    previewCanvas.width = 300;
    previewCanvas.height = 300;

    ctx.drawImage(canvas, 0, 0, 300, 300);

    document.getElementById('code-preview').appendChild(previewCanvas);

    createDownloadButton(canvas);
}

// DOWNLOAD
function createDownloadButton(canvas) {

    const downloadButton = document.createElement('button');
    downloadButton.textContent = 'Download QR Code';

    downloadButton.onclick = function() {

        const link = document.createElement('a');

        link.href = canvas.toDataURL();
        link.download = 'qr_code.png';
        link.click();
    };

    document.getElementById('code-preview').appendChild(downloadButton);
}
