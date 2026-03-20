Node.js version: 22.15.1
MongoDB: The project uses MongoDB, with connection details set via environment variables:
Host: MONGO_HOST (default '127.0.0.1')
Port: MONGO_PORT (default 27017)
Database: MONGO_DB (set in your .env file)
Webhook Testing: The project uses npm install -g @webhooksite/cli to simulate webhooks during testing.
Main backend stack: Node.js (Express), Mongoose for MongoDB, and TypeScript.

To forward to local 
whcli forward --token YOUR_UNIQUE_ID --target http://localhost:3000/v1/webhooks/mandate

Also can use ngrok

npm install ngrok -g

ngrok config add-authtoken YOUR_AUTH_TOKEN_HERE

ngrok http 3000