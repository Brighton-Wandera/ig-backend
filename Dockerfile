FROM mcr.microsoft.com/playwright:v1.40.0-focal

# Install FFmpeg
RUN apt-get update && apt-get install -y ffmpeg && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Install Playwright browsers
RUN npx playwright install chromium

# Copy source code
COPY . .

# Create directories
RUN mkdir -p cookies temp

# Expose port
EXPOSE 3000

# Start server
CMD ["node", "server.js"]
