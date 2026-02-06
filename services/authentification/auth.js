const { error } = require("console");
const crypto = require("crypto")

function jwtSignHS256(header,payload,secret){
    if(!header || !payload || !secret ){
        throw new Error("missing argument to encoded");
    }
    //convert in string & make them baseURL to avoid strange charactere to be sure 
    //const newHeader = base64url(JSON.stringify(header));
    //const newPayload = base64url(JSON.stringify(payload));
    
    var response = header+"."+payload;
    const hmac = crypto.createHmac('sha256',secret);
    hmac.update(response);
    const signature = hmac.digest('base64url');
    return signature ;
}


//send back the token if it verify else throw error 
function jwtVerifyHS256(token,secret){
    var [header64, payload64, signature64] = token.split(".");
    if(!header64 ||!payload64 ||!signature64){
        throw new Error("missing argurment in the token to verify it")
    }
    const header = JSON.parse(decodeBase64url(header64))
    const payload = JSON.parse(decodeBase64url(payload64))
    const computeSignature = jwtSignHS256(header,payload,secret);

    if(computeSignature === signature64 ){
        const date = new Date();
        const now = Math.floor(Date.now() / 1000);
        const exp = payload.exp;
        if(exp < now){
            throw new Error("token expire");
        }
        return token;
    }else{
        throw new Error("signature is not the same, header/payload has been modify");
    }
}


function base64url(str) {
  return Buffer.from(str, 'utf8').toString('base64url');
}

function decodeBase64url(str){
    return Buffer.from(str,'base64url').toString('utf8');
}

module.exports = { jwtSignHS256, jwtVerifyHS256 };