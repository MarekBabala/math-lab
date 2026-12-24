// Python runs in this Web Worker, not on a server.
let pyodide, busy = false;
async function initialize(){
 if(pyodide)return;
 if(typeof loadPyodide==='undefined')importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js');
 pyodide=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/'});
}
self.onmessage=async({data})=>{
 if(busy)return;busy=true;
 let output='',loading=true,names;
 try{
  self.postMessage({type:'status',text:'Loading Python runtime…'});
  await initialize();
  self.postMessage({type:'status',text:'Loading requested packages…'});
  await pyodide.loadPackagesFromImports(data.code);
  loading=false;
  pyodide.setStdout({batched: s=>{output+=s+'\n';}});
  pyodide.setStderr({batched: s=>{output+=s+'\n';}});
  self.postMessage({type:'status',text:'Running Python…'});
  // A worker has no DOM; render plots to an off-screen PNG using Agg.
  if(data.code.includes('matplotlib')) await pyodide.runPythonAsync("import matplotlib; matplotlib.use('Agg', force=True)");
  // Every run starts without the variables of the run before.
  names=pyodide.globals.get('dict')();
  names.set('__name__','__main__');
  await pyodide.runPythonAsync(data.code,{globals:names});
  let plot=null;
  if(data.code.includes('matplotlib')){
    plot=await pyodide.runPythonAsync(`import io, base64
import matplotlib.pyplot as plt
if plt.get_fignums():
    _buf = io.BytesIO()
    plt.savefig(_buf, format='png', dpi=125, bbox_inches='tight')
    _plot = base64.b64encode(_buf.getvalue()).decode('ascii')
else:
    _plot = ''
_plot`);
  }
  self.postMessage({type:'result',output:output||'Completed successfully.',plot:plot||null});
 }catch(e){
  // Leave out the way through Pyodide's own files. The visitor's code starts at "<exec>".
  const all=String(e),own=all.slice(Math.max(0,all.indexOf('  File "<exec>"')));
  const text=own.replace(/^  File "<exec>", line (\d+)(, in <module>)?/gm,'Line $1');
  self.postMessage({type:'error',text,output,loading});
 }
 finally{
  names?.destroy();
  // Figures that are still open would appear in the next run.
  if(pyodide)pyodide.runPython("import sys\nif 'matplotlib.pyplot' in sys.modules: sys.modules['matplotlib.pyplot'].close('all')");
  busy=false;
 }
};
