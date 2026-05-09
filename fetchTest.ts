import fetch from "node-fetch";

async function main() {
  try {
    const res = await fetch("http://localhost:3000/api/projects");
    console.log("Status:", res.status);
    console.log("Headers:", res.headers.raw());
    const body = await res.text();
    console.log("Body:", body);
  } catch(e) {
    console.error("Error:", e);
  }
}
main();
