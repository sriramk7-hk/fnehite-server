import * as dotenv from "dotenv"
dotenv.config({ quiet: true })

import express from "express"
import http from "http"
import bodyParser from "body-parser"
import cookieParser from "cookie-parser"
import cors from "cors"
import compression from "compression"
import DB from "./utils/db"
import router from "./router"
import  { GlobalErrorHandler } from "./utils/error-handler"
import morgan from "morgan"
import passportHelper from "./utils/passport"
import passport from "passport"
import { InitializeServer, getClientIpFromRequest } from "./utils/util"
import { InitializeWebhooks } from "./webhooks"
import { InitializePostbacks } from "./postbacks"
import fintechPrimitives from "./constants/fintech-primitives"
import path from "path"

const app = express()
const PORT = process.env.PORT

DB.init((err: any) => {
    if (err) {
        throw err;
    }
})

let JWTpassportInstance = passportHelper.init(passport)

app.set('trust proxy', true);

app.use(express.static(path.join(__dirname, 'public')))
app.use(cors({ credentials: true, origin: "*" }))
app.use(morgan("short"))
app.use(compression())
app.use(bodyParser.json())
app.use(bodyParser.urlencoded({ extended: true }));
app.use(cookieParser())

// CLIENT IP ADDRESS
app.use((req, res, next) => {
  req.headers.client_ip = getClientIpFromRequest(req);
  next();
});

app.use(fintechPrimitives.API_BASE_URL, router.WITH_OUT_TOKEN())
app.use(`${fintechPrimitives.API_BASE_URL}`, router.WITH_TOKEN(JWTpassportInstance));
app.use(`${fintechPrimitives.WEBHOOKS_BASE_URL}`, InitializeWebhooks())
app.use(`${fintechPrimitives.POST_BACK_BASE_URL}`, InitializePostbacks())
app.use(GlobalErrorHandler)

const server = http.createServer(app)

server.listen(PORT, () => {
    InitializeServer()
    console.log(`Server Started at http://localhost:${PORT}`)
})
