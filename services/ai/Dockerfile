FROM node:18-slim

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and install dependencies
COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 8004

# Start the server
CMD ["node", "index.js"]
