const MAX_FILE_SIZE = 40 * 1024 * 1024;
const dropZone=document.getElementById('drop-zone');
const fileInput=document.getElementById('file-input');
const message=document.getElementById('message');
const results=document.getElementById('results');


fileInput.addEventListener('change',function(){
    const file=fileInput.files[0];

    if(!file)
    {
        return ;
    }
    fileInput.value = ''; // lets the user pick the same file again later
    handleFile(file);
    
});
function showMessage(text, isError=false){
    message.textContent=text;
    if(isError){
        message.classList.add('error');
    }else{
        message.classList.remove('error');
    }
}
// Looks at the first bytes of a file and says what it really is
function detectImageType(bytes){
    // A JPEG always starts with the bytes FF D8 FF
    if(bytes[0]===0xFF && bytes[1]===0xD8 && bytes[2]===0xFF){
        return 'JPEG';
    }

    // A PNG always starts with these 8 bytes
    const pngSignature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    let isPng = true;
    for (let i = 0; i < pngSignature.length; i++) {
        if (bytes[i] !== pngSignature[i]) {
        isPng = false;
        break;
        }
    }
    if(isPng){
        return 'PNG';
    }

    return null;
}
async function handleFile(file){
    resetResults();

    if(file.size > MAX_FILE_SIZE){
        showMessage('That file is too large. The limit is 40 MB.', true);
        return;
    }
    showMessage('checking file...');
    const firstBytes = await file.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(firstBytes);

    const type = detectImageType(bytes);

    if (type === null) {
        showMessage('That isn’t a JPEG or PNG image. Please choose a .jpg or .png file.', true);
        return;
    }

    const imageUrl=URL.createObjectURL(file);
    try{
        const image=await loadImage(imageUrl);
        // Free the previous preview's memory, then remember the new one
        if(currentOriginalUrl){
            URL.revokeObjectURL(currentOriginalUrl);
        }
        currentOriginalUrl=imageUrl;

        originalPreview.src=imageUrl;
        originalFormat.textContent=type;
        originalDimensions.textContent=image.naturalWidth + '*' +image.naturalHeight+' px';
        originalSize.textContent=formatBytes(file.size);

        let metadata = {};
        try {
        metadata = (await exifr.parse(file)) || {};
        } catch (error) {
        console.warn('Could not read metadata:', error);
        }
        let gps = null;
        try {
        gps = await exifr.gps(file);
        } catch (error) {
        console.warn('Could not read GPS:', error);
        }

        displayMetadata(metadata, gps);
        const clean = await stripMetadata(image, type);
        const cleanUrl = URL.createObjectURL(clean.blob);

        if (currentCleanUrl) {
        URL.revokeObjectURL(currentCleanUrl);
        }
        currentCleanUrl = cleanUrl;

        cleanPreview.src = cleanUrl;
        cleanFormat.textContent = type;
        cleanDimensions.textContent = clean.width + ' × ' + clean.height + ' px';
        cleanSize.textContent = formatBytes(clean.blob.size);

        showSizeComparison(file.size, clean.blob.size);

        downloadButton.href = cleanUrl;
        downloadButton.download = getCleanFileName(file.name, type);

        results.hidden=false;
        showMessage('');
    }   catch(error){
        URL.revokeObjectURL(imageUrl);
        resetResults();
        showMessage(error.message,true);
    }
}
let dragDepth=0;
dropZone.addEventListener('dragenter',function(event){
    event.preventDefault();
    dragDepth++;
    dropZone.classList.add('is-over');
});
dropZone.addEventListener('dragover',function(event){
    event.preventDefault();
});

dropZone.addEventListener('dragleave',function(){
    dragDepth--;
    if(dragDepth===0){
        dropZone.classList.remove('is-over');
    }
});
dropZone.addEventListener('drop',function(event){
    event.preventDefault();
    dragDepth=0;
    dropZone.classList.remove('is-over');
    const file=event.dataTransfer.files[0];
    if(!file){
        return;
    }
    handleFile(file);
});

// Safety net: if a file is dropped OUTSIDE the drop zone,
// don't let the browser navigate away to display it
window.addEventListener('dragover',function(event){
    event.preventDefault();
});
window.addEventListener('drop',function(event){
    event.preventDefault();
});

const originalPreview=document.getElementById('original-preview');
const originalFormat=document.getElementById('original-format');
const originalDimensions=document.getElementById('original-dimensions');
const originalSize=document.getElementById('original-size');

let currentOriginalUrl=null;

function formatBytes(bytes) {
  if (bytes < 1024) {
    return bytes + ' B';
  }
  if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(1) + ' KB';
  }
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function loadImage(url){
    return new Promise(function(resolve,taregt){
        const image=new Image();
        image.onload=function(){
            resolve(image);
        };
        image.onerror=function(){
            PromiseRejectionEvent(new Error('The browser could not read this image.The file may be damdaged.'));
        };

        image.src=url;
    });
}

const metadataSummary = document.getElementById('metadata-summary');
const metadataTable = document.getElementById('metadata-table');
const metadataBody = document.getElementById('metadata-body');

function formatValue(value) {
  if (value instanceof Date) {
    return value.toLocaleString();
  }
  if (Array.isArray(value)) {
    return value.join(', ');
  }
  if (typeof value === 'object') {
    return null; // raw binary data is not useful to show
  }

  let text = String(value);
  if (text.length > 150) {
    text = text.slice(0, 150) + '…'; // keep very long values short
  }
  return text;
}
function addRow(label, text, isSensitive) {
  const row = document.createElement('tr');
  const labelCell = document.createElement('th');
  const valueCell = document.createElement('td');

  labelCell.scope = 'row';
  labelCell.textContent = label;
  valueCell.textContent = text;

  if (isSensitive) {
    row.classList.add('sensitive');
  }

  row.append(labelCell, valueCell);
  metadataBody.append(row);
}
// Fills the table from the metadata object (and optional GPS coordinates)
function displayMetadata(metadata, gps) {
  metadataBody.replaceChildren(); // remove rows from any previous image
  let rowCount = 0;

  // GPS first, because it is the most revealing field
  if (gps && typeof gps.latitude === 'number' && typeof gps.longitude === 'number') {
    addRow('GPS location', gps.latitude.toFixed(5) + ', ' + gps.longitude.toFixed(5), true);
    rowCount++;
  }

  for (const [key, value] of Object.entries(metadata)) {
    if (key === 'latitude' || key === 'longitude') {
      continue; // already shown in the GPS row above
    }

    const text = formatValue(value);
    if (text === null) {
      continue;
    }

    addRow(key, text, key.startsWith('GPS'));
    rowCount++;
  }

  metadataTable.hidden = rowCount === 0;

  if (rowCount === 0) {
    metadataSummary.textContent = 'No metadata found. Screenshots and images saved from social media often have none.';
  } else if (gps) {
    metadataSummary.textContent = 'Found ' + rowCount + ' fields, including GPS coordinates.';
  } else {
    metadataSummary.textContent = 'Found ' + rowCount + (rowCount === 1 ? ' field.' : ' fields.');
  }
}
const cleanPreview = document.getElementById('clean-preview');
const cleanFormat = document.getElementById('clean-format');
const cleanDimensions = document.getElementById('clean-dimensions');
const cleanSize = document.getElementById('clean-size');
const JPEG_QUALITY = 0.92; // 0 to 1: higher means better quality and bigger files

let currentCleanUrl = null; // remembers the last clean preview URL so we can free it

// Exports a canvas as a file (Blob). Wrapped in a Promise so we can use "await".
function canvasToBlob(canvas, mimeType, quality) {
  return new Promise(function (resolve, reject) {
    canvas.toBlob(function (blob) {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('This image is too large for the browser to re-save.'));
      }
    }, mimeType, quality);
  });
}
async function stripMetadata(image, type) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;

  const context = canvas.getContext('2d');
  context.drawImage(image, 0, 0);

  const mimeType = type === 'JPEG' ? 'image/jpeg' : 'image/png';
  const blob = await canvasToBlob(canvas, mimeType, JPEG_QUALITY);

  return {
    blob: blob,
    width: canvas.width,
    height: canvas.height
  };
}
const sizeBefore = document.getElementById('size-before');
const sizeAfter = document.getElementById('size-after');
const sizeChange = document.getElementById('size-change');
const downloadButton = document.getElementById('download-button');
// Fills the "File size" card
function showSizeComparison(originalBytes, cleanBytes) {
  const difference = cleanBytes - originalBytes;
  const percent = Math.abs(difference / originalBytes * 100).toFixed(1);

  sizeBefore.textContent = formatBytes(originalBytes);
  sizeAfter.textContent = formatBytes(cleanBytes);

  if (difference === 0) {
    sizeChange.textContent = 'No change';
  } else if (difference < 0) {
    sizeChange.textContent = '−' + formatBytes(-difference) + ' (' + percent + '% smaller)';
  } else {
    sizeChange.textContent = '+' + formatBytes(difference) + ' (' + percent + '% larger)';
  }
}
// photo.jpg becomes photo-clean.jpg
function getCleanFileName(originalName, type) {
  const lastDot = originalName.lastIndexOf('.');
  const baseName = lastDot > 0 ? originalName.slice(0, lastDot) : originalName;
  const extension = type === 'JPEG' ? 'jpg' : 'png';

  return baseName + '-clean.' + extension;
}
const resetButton = document.getElementById('reset-button');

// Clears everything related to the current image
function resetResults() {
  if (currentOriginalUrl) {
    URL.revokeObjectURL(currentOriginalUrl);
    currentOriginalUrl = null;
  }
  if (currentCleanUrl) {
    URL.revokeObjectURL(currentCleanUrl);
    currentCleanUrl = null;
  }

  originalPreview.removeAttribute('src');
  cleanPreview.removeAttribute('src');
  downloadButton.removeAttribute('href');
  downloadButton.removeAttribute('download');
  metadataBody.replaceChildren();

  results.hidden = true;
  showMessage('');
}

resetButton.addEventListener('click', function () {
  resetResults();
  fileInput.focus(); // gives keyboard users somewhere to continue from
});