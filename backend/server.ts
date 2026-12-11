import express, { type Request, type Response } from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/status", (req: Request, res: Response) => {
  res.json({ meddelande: "Monopol-servern är igång!" });
});

const gameLogs: string[] = [
  "Spelet har startat",
  "Spelare 1 slog tärningen"
];

app.get("/api/logs", (req, res) => {
  res.json({ logs: gameLogs });
});

app.get("/logs", (req, res) => {
  res.json({ logs: gameLogs });
});

app.listen(3001, () => {
  console.log("Server körs på http://localhost:3001");
});