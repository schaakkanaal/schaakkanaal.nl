// Keep the original bank available for every already-started course.
async function read(path,signal){
 const response=await fetch(path,{signal});
 if(!response.ok)throw Error("Opgavenbestand niet beschikbaar");
 return response.json();
}
export const loadGm=signal=>read("./gm-preview.json?v=0.2.1",signal);
export function choosePreviewBank(legacy,gm,state){
 if(state&&JSON.stringify(state.bank)===JSON.stringify(legacy.map(p=>p.id)))return legacy;
 return [gm,...legacy.slice(1)];
}
export async function loadPreviewBank(state,signal){
 const legacy=await read("./puzzles-preview-20.json?v=0.1.4",signal);
 if(state&&JSON.stringify(state.bank)===JSON.stringify(legacy.map(p=>p.id)))return legacy;
 return choosePreviewBank(legacy,await loadGm(signal),state);
}
