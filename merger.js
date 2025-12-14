const ffmpeg = require('fluent-ffmpeg');
const path = require('path');
const fs = require('fs');

const TEMP_DIR = path.join(__dirname, 'temp');

/**
 * Merges separate video and audio streams into a single MP4
 * Used when Instagram returns DASH streams
 */
async function mergeStreams(videoUrl, audioUrl, outputFileName) {
    return new Promise((resolve, reject) => {
        const outputPath = path.join(TEMP_DIR, outputFileName);

        ffmpeg()
            .input(videoUrl)
            .input(audioUrl)
            .outputOptions([
                '-c:v copy',    // Copy video codec (no re-encode)
                '-c:a aac',     // AAC audio
                '-shortest'     // Match shortest stream
            ])
            .output(outputPath)
            .on('end', () => {
                console.log(`Merged to: ${outputPath}`);
                resolve(outputPath);
            })
            .on('error', (err) => {
                console.error('FFmpeg error:', err.message);
                reject(err);
            })
            .run();
    });
}

/**
 * Cleans up temp files older than 1 hour
 */
function cleanupTempFiles() {
    const files = fs.readdirSync(TEMP_DIR);
    const now = Date.now();
    const maxAge = 60 * 60 * 1000; // 1 hour

    files.forEach(file => {
        const filePath = path.join(TEMP_DIR, file);
        const stats = fs.statSync(filePath);

        if (now - stats.mtimeMs > maxAge) {
            fs.unlinkSync(filePath);
            console.log(`Cleaned up: ${file}`);
        }
    });
}

// Run cleanup every 30 minutes
setInterval(cleanupTempFiles, 30 * 60 * 1000);

module.exports = { mergeStreams, cleanupTempFiles };
