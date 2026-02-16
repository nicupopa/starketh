// url will be used to parse the url (captain obvious at your service).
const url = require('url');
// fs stands for FileSystem, it's the module to use to manipulate files on the disk.
const fs = require('fs');
// path is used only for its parse method, which creates an object containing useful information about the path.
const path = require('path');

const ai = require("./starKeth.js");

const baseFrontPath = '/api/ai';
function manageRequest(request, response) {
    console.log(`Managing request ${request.url}`);
    // First let's parse the URL, extract the path, and parse it into an easy-to-use object.
    // We add the baseFrontPath at the beginning to limit the places to search for files.
    const parsedUrl = url.parse(request.url);
    let pathName = `.${parsedUrl.pathname}`;
    //let extension = path.parse(pathName).ext;
    // Uncomment the line below if you want to check in the console what url.parse() and path.parse() create.
    console.log(parsedUrl, pathName, path.parse(pathName));
    const params = new URLSearchParams(parsedUrl.query);
    if(parsedUrl.pathname.endsWith("/setup")){
        try{
            const dico = params.get('setupDictionnary');
            ai.setup(dico);
            response.end();
        }catch(error){
            return error.message();
        }

    }

    
}






exports.manage = manageRequest;