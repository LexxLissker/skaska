// Run inside the API container with the compiled production configuration.
const V=require('@vendure/core'), fs=require('fs');
const {config}=require('/app/apps/api/dist/vendure-config');
const rows=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const cats=['pelmeni','vareniki','hinkali','manty','khanum'];
const titles=['Пельмени','Вареники','Хинкали','Манты','Ханум'];
const labels=[['Мясо и птица','Рыба и морепродукты'],['Сытные','Сладкие','Авторские'],['Мясо, сыр и грибы','Рыба и морепродукты'],['Мясо и овощи','Рыба на пару'],['Паровые рулеты']];
const slug=s=>s.toLowerCase().replace(/[а-яё]/g,c=>('a b v g d e e zh z i y k l m n o p r s t u f kh ts ch sh shch _ y _ e yu ya'.split(' ')['абвгдеёжзийклмнопрстуфхцчшщъыьэюя'.indexOf(c)])).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const tr=(name,extra={})=>[{languageCode:'ru',name,...extra}];
(async()=>{
 const {app}=await V.bootstrapWorker(config);
 try{
 const get=k=>app.get(V[k]), ctx=await get('RequestContextService').create({apiType:'admin',languageCode:'ru'});
 await get('TransactionalConnection').withTransaction(ctx,async c=>{
 const p=get('ProductService'),v=get('ProductVariantService'),coll=get('CollectionService'),fv=get('FacetValueService');
 const old=(await p.findAll(c,{take:500})).items;
 if(old.some(x=>x.slug.startsWith('menu-v2-'))||rows.length!==81) throw Error('Unexpected catalog, stopping');
 const collections=(await coll.findAll(c,{take:500})).items;
 const facets=(await get('FacetService').findAll(c,{take:100})).items;
 const values=await fv.findAll(c,'ru');
 const tax=(await get('TaxCategoryService').findAll(c,{})).items[0].id;
 for(const [i,code] of cats.entries()){
 const root=collections.find(x=>x.name===titles[i]), cf=values.find(x=>x.code===code);
 if(!root||!cf)throw Error('Missing category '+code);
 const groups=[...new Set(rows.filter(r=>Number(r.category[0])===i+1).map(r=>r.group))];
 if(groups.length!==labels[i].length)throw Error('Group mismatch');
 for(const [j,g] of groups.entries()){
 const label=labels[i][j], f=facets.find(x=>x.code==='subcategory');
 const val=await fv.create(c,f,{facetId:f.id,code:code+'-menu-v2-'+j,translations:tr(label)});
 await coll.create(c,{parentId:root.id,isPrivate:false,translations:tr(label,{slug:code+'-'+slug(label),description:label+' — '+titles[i].toLowerCase()+' ручной лепки.'}),filters:[{code:'facet-value-filter',arguments:[{name:'facetValueIds',value:JSON.stringify([String(val.id)])},{name:'containsAny',value:'false'},{name:'combineWithAnd',value:'true'}]}]});
 for(const r of rows.filter(r=>r.group===g)){
 const s='menu-v2-'+slug(r.name), product=await p.create(c,{facetValueIds:[cf.id,val.id],translations:tr(r.name,{slug:s,description:r.description.replace(/Гипоаллергенное /gi,'')+' Подача: '+r.serving}),customFields:{categoryCode:code,filling:r.name}});
 const group=await get('ProductOptionGroupService').create(c,{code:s,translations:tr('Фасовка')});
 await p.addOptionGroupToProduct(c,product.id,group.id);
 for(const [idx,[pack,price]] of Object.entries(r.packs).entries()){
 const opt=await get('ProductOptionService').create(c,group.id,{code:s+'-'+idx,translations:tr(pack)});
 await v.create(c,[{productId:product.id,sku:s+'-'+(idx?'1000':'500'),price:price*100,taxCategoryId:tax,optionIds:[opt.id],trackInventory:'FALSE',translations:tr(r.name+', '+pack)}]);
 }
 }
 }
 }
 for(const x of old)if(x.enabled)await p.update(c,{id:x.id,enabled:false});
 for(const x of collections)if(!titles.includes(x.name)&&!x.isRoot&&!x.isPrivate)await coll.update(c,{id:x.id,isPrivate:true});
 });
 console.log('COMMITTED MENU V2');
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
