export const contact=Object.freeze({name:'Demo Visitor',email:'alex@example.com',location:'Sample town'});
export const businesses={
 plumbing:{name:'Acme Plumbing',prefix:'AP',fields:[
  {key:'job',label:'What needs attention?',step:1,options:[['tap','Tap or sink'],['toilet','Toilet'],['radiator','Radiator'],['other','Something else']]},
  {key:'situation',label:'What would you like help with?',step:1,options:[['drip','A drip or small leak'],['repair','Something is not working'],['replace','Replacement or installation'],['advice','Advice on the next step']]},
  {key:'property',label:'What kind of property?',step:2,options:[['house','House'],['flat','Flat'],['other','Another type of home']]},
  {key:'timing',label:'When would you like to discuss it?',step:2,options:[['soon','Soon, subject to availability'],['planned','A planned project'],['flexible','Timing is flexible']]}
 ]},
 photography:{name:'Acme Photography',prefix:'AF',fields:[
  {key:'kind',label:'What are we making pictures for?',step:1,options:[['product','Products or still life'],['portrait','People and portraits'],['brand','A brand story'],['advice','I would like creative guidance']]},
  {key:'use',label:'Where will the images appear?',step:1,options:[['website','A website or online shop'],['campaign','A campaign'],['social','Social content'],['mixed','A mix of uses']]},
  {key:'scope',label:'How much have you planned?',step:2,options:[['idea','An early idea'],['brief','A brief is ready'],['series','A series of images'],['guidance','Help shaping the brief']]},
  {key:'timing',label:'What is the timing?',step:2,options:[['month','Within the next month'],['later','A future project'],['flexible','Timing is flexible']]}
 ]}
};
export function validate(body){
 const fail=m=>{throw Object.assign(new Error(m),{status:400})};
 if(!body||typeof body!=='object'||Array.isArray(body))fail('Check the sample enquiry.');
 const keys=Object.keys(body);if(keys.some(k=>!['business','requestId','values','contact','consent','website'].includes(k)))fail('Unexpected enquiry details.');
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.requestId||''))fail('Start a new sample enquiry.');
 if(!Object.hasOwn(businesses,body.business))fail('Choose a demo business.');
 if(body.consent!==true||body.website!=='')fail('Confirm that this is a test enquiry.');
 if(!body.contact||Object.keys(body.contact).length!==3||Object.entries(contact).some(([k,v])=>body.contact[k]!==v))fail('Use the supplied fictional contact details.');
 const b=businesses[body.business];
 if(!body.values||typeof body.values!=='object'||Array.isArray(body.values)||Object.keys(body.values).length!==b.fields.length)fail('Complete the project choices.');
 const values={},summary=[];
 for(const f of b.fields){const selected=f.options.find(o=>o[0]===body.values[f.key]);if(!selected)fail('Choose an option for '+f.label.toLowerCase());values[f.key]=selected[0];summary.push({label:f.label,value:selected[1]});}
 return {business:body.business,requestId:body.requestId.toLowerCase(),values,contact:{...contact},consent:true,summary};
}
