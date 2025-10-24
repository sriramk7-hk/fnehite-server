const CONTROLLER = "controller"
const MODIFIER = "modifier"
const VIEWER = "viewer"

const ADMIN_PROFILE = {
    profile: "admin",
    roles: [CONTROLLER, MODIFIER, VIEWER]
}


const MEMBER = {
    profile: "member",
    roles: [VIEWER]
}

export default { ADMIN_PROFILE, MEMBER }