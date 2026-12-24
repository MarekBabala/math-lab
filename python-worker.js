// Python runs in this Web Worker, not on a server.
let pyodide, busy = false;
async function initialize(){
 if(pyodide)return;
 if(typeof loadPyodide==='undefined')importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js');
 pyodide=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/'});
}
self.onmessage=async({data})=>{
 if(busy)return;busy=true;
 let output='';
 try{
  self.postMessage({type:'status',text:'Loading Python runtime…'});
  await initialize();
  self.postMessage({type:'status',text:'Loading requested packages…'});
  await pyodide.loadPackagesFromImports(data.code);
  pyodide.setStdout({batched: s=>{output+=s+'\n';}});
  pyodide.setStderr({batched: s=>{output+=s+'\n';}});
  self.postMessage({type:'status',text:'Running Python…'});
  // A worker has no DOM; render plots to an off-screen PNG using Agg.
  if(data.code.includes('matplotlib')) await pyodide.runPythonAsync("import matplotlib; matplotlib.use('Agg', force=True)");
  await pyodide.runPythonAsync(data.code);
  let plot=null;
  if(data.code.includes('matplotlib')){
    plot=await pyodide.runPythonAsync(`import io, base64
import matplotlib.pyplot as plt
if plt.get_fignums():
    _buf = io.BytesIO()
    plt.savefig(_buf, format='png', dpi=125, bbox_inches='tight')
    plt.close('all')
    _plot = base64.b64encode(_buf.getvalue()).decode('ascii')
else:
    _plot = ''
_plot`);
  }
  self.postMessage({type:'result',output:output||'Completed successfully.',plot:plot||null});
 }catch(e){self.postMessage({type:'error',text:String(e),output});}
 finally{busy=false;}
};
