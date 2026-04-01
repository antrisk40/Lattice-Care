# Use the lightweight Alpine version of Node
FROM node:22-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the Prisma schema and generate the client
# (Crucial step: Prisma needs to generate binaries for Linux Alpine)
COPY prisma ./prisma/
RUN npm install -D prisma@^6.19.0
RUN npx --yes prisma generate

# Copy the rest of your application code
COPY . .

# Expose the port your Express server runs on
EXPOSE 4000

# The command to start your application
CMD ["node", "src/server.js"]