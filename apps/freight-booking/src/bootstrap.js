/* Startup boundary: identity stays with VesaAuth and preferences stay global. */
(function(root){
'use strict';
const owner=root.VesaAuth?.session?.()||{email:"guest-freight@local.invalid",name:"Guest",role:""};
const book=root.VesaFreightBook,copy=root.VesaFreightCopy;
const port=new root.VesaFreightPort(owner.email,root.localStorage,book);
const report=new root.VesaFreightReport(book,copy);
new root.VesaFreightWorkspace(owner,book,port,copy,report).start();
})(window);
