import { apiRouter } from "./routes";

const express = require('express');
const app = express()
export const port = 5000


app.use("/api/v1",apiRouter)

export default app

