export function demoTarget(source){
  const databaseName=source.DEMO_MONGODB_DB||"haulbook_demo";
  const uri=source.MONGODB_URI||"mongodb://127.0.0.1:27017";
  // Restrict destructive demo reset to an explicit local single-host URI.
  if(source.NODE_ENV==="production"||databaseName!=="haulbook_demo"||
    !/^mongodb:\/\/(127\.0\.0\.1|localhost|\[::1\])(?::([1-9]\d{0,4}))?\/?$/.test(uri))throw Error("Demo seeding is local-only and requires haulbook_demo; production, credentials and remote URIs are refused.");
  const port=uri.match(/:(\d+)\/?$/)?.[1];if(port&&Number(port)>65535)throw Error("Invalid demo MongoDB port.");
  return {databaseName,uri};
}
