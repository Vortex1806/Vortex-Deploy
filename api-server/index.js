const express = require("express")
const { exec } = require("child_process")
const { uniqueNamesGenerator, adjectives, animals } = require("unique-names-generator")
const Redis = require("ioredis")
const http = require("http")
const { Server } = require("socket.io")

const app = express()
app.use(express.json())
app.use(express.static("public"))

const server = http.createServer(app)
const io = new Server(server)

const redis = new Redis({
  host: "redis",
  port: 6379
})

const subscriber = new Redis({
  host: "redis",
  port: 6379
})

io.on("connection",(socket)=>{
    socket.on("subscribe",(slug)=>{
        socket.join(slug)
    })
})

subscriber.psubscribe("logs:*")

subscriber.on("pmessage",(pattern,channel,message)=>{

    const slug = channel.split(":")[1]

    io.to(slug).emit("log",message)

})

app.post("/deploy",(req,res)=>{

    const {gitUrl, slug:requestedSlug} = req.body

    const slug = requestedSlug || uniqueNamesGenerator({
        dictionaries:[adjectives,animals],
        separator:"-",
        style:"lowerCase"
    })

    console.log("starting deployment for",slug);

    const cmd = `
    docker run --rm \
    --network vortex-deploy_default \
    -e GIT_REPOSITORY_URL=${gitUrl} \
    -e PROJECT_ID=${slug} \
    -v /var/www/deployments:/home/app/deployments \
    vortex-builder
    `

    const process = exec(cmd)

    process.stdout.on("data",(data)=>{
        console.log(data.toString())
    })

    process.stderr.on("data",(data)=>{
        console.error(data.toString())
    })

    process.on("close",(code)=>{
        console.log("Builder finished with code:",code)
    })

    res.json({
        slug,
        url:`http://${slug}.192.168.0.123.sslip.io:8000`
    })

})

server.listen(9000,()=>{
    console.log("API server running on 9000")
})