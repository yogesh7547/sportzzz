
import AgentAPI from "apminsight";
AgentAPI.config();


import express from "express";
import { matchRouter } from "./routes/matchRouter.js";
import { commentaryRouter } from "./routes/commentary.js";
import { eventRouter } from "./routes/eventRouter.js";
import http from "http";
import  {attatchWebsocketServer}  from "./ws/server.js";
import {securityMiddleware} from './arcjet.js';
import cors from "cors";


const PORT = Number(process.env.PORT || 8000);
const HOST = process.env.HOST || '0.0.0.0';
const app = express();

const server= http.createServer(app);

app.use(cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
}));

app.use(express.json()); 


app.get("/", (_req, res) => {
  res.json({ message: "Hello from the Express server!" });
}); 

app.use(securityMiddleware());

app.use("/matches", matchRouter);
app.use("/matches/:id/commentary", commentaryRouter);
app.use("/matches/:id/events", eventRouter);

const {broadcastMatchCreated,broadcastCommentary , broadcastScoreUpdate, broadcastMatchEvent,} = attatchWebsocketServer(server);
app.locals.broadcastMatchCreated = broadcastMatchCreated; 
app.locals.broadcastCommentary = broadcastCommentary; 
app.locals.broadcastScoreUpdate = broadcastScoreUpdate;
app.locals.broadcastMatchEvent = broadcastMatchEvent;

server.listen(PORT,HOST, () => {
  const baseURL = HOST === '0.0.0.0' ? `http://localhost:${PORT}` : `http://${HOST}:${PORT}`; 
  console.log(`Server listening at ${baseURL}`); 
  console.log(`WebSocket server listening at ${baseURL.replace('http', 'ws')}/ws`); 
});  