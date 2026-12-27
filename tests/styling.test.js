import test from 'node:test';
import assert from 'node:assert/strict';
import {
  imageStylingLook, filterStylingImages, hasBothStylingLooks, supportsBomberStyling,
  imagesForVariantColor, normaliseStylingLook, stylingProductPath,
  cardStylingLook, productEntryStylingLook,
} from '../src/utils/styling.js';
import {fetchShopifyProducts, sortProductImages} from '../src/utils/shopify.js';

const photo = (role, shot) => ({
  src: 'https://example.invalid/' + role + '__' + shot + '.jpg',
  altText: 'Bomber jacket, ' + role + ' model, ' + shot,
  variantIds: ['black-xs', 'black-s'],
});
const original = ['editorial-open-zip','front','back','side','detail'].flatMap(shot => [photo('male',shot), photo('female',shot)]);

test('role uses whole tokens and explicit alt metadata, not substrings', () => {
  assert.equal(imageStylingLook({altText:'female model front'}), 'WOMENS');
  assert.equal(imageStylingLook({altText:'male model front'}), 'MENS');
  assert.equal(imageStylingLook({altText:"Women’s looks",src:'/male__front.png'}), 'WOMENS');
  assert.equal(imageStylingLook({altText:'male and female models'}), 'SHARED');
  assert.equal(imageStylingLook('https://cdn.example/male__front.png?v=123'), 'MENS');
  assert.equal(imageStylingLook('https://cdn.example/female%20front.jpg'), 'WOMENS');
  assert.equal(imageStylingLook('https://cdn.example/unknown%ZZ.jpg'), 'UNKNOWN');
  assert.equal(imageStylingLook('https://cdn.example/image.jpg?name=female'), 'UNKNOWN');
});
test('All respects editorial sequence; each look retains the right five views', () => {
  assert.deepEqual(filterStylingImages(original, 'ALL'), original);
  const men = filterStylingImages(original, 'MENS');
  const women = filterStylingImages(original, 'WOMENS');
  assert.equal(men.length,5);
  assert.equal(women.length,5);
  assert.equal(men[0],original[0]);
  assert.equal(women[0],original[1]);
  assert.ok(men.every(img=>imageStylingLook(img)==='MENS'));
  assert.ok(women.every(img=>imageStylingLook(img)==='WOMENS'));
});
test('unclassified, incomplete, or unrelated product metadata never removes all images', () => {
  const unknown=[{src:'/detail.jpg',altText:'Close up'}];
  assert.deepEqual(filterStylingImages(unknown, 'WOMENS'),unknown);
  assert.deepEqual(filterStylingImages(original.filter(p=>imageStylingLook(p)==='MENS'),'WOMENS'),original.filter(p=>imageStylingLook(p)==='MENS'));
  assert.equal(hasBothStylingLooks(unknown),false);
  assert.equal(supportsBomberStyling({title:'Unisex Crimson VoidBomber Jacket'},original),true);
  assert.equal(supportsBomberStyling({title:'Unisex T-Shirt'},original),false);
  assert.equal(supportsBomberStyling({title:"Men's Bomber Jacket"},original),false);
  assert.equal(supportsBomberStyling({title:'Unisex Bomber Jacket'},unknown),false);
});
test('color selection and route styling never alter variant identity', () => {
  const other = {...photo('female','front'),variantIds:['white-s']};
  const entries = [...original,other];
  const variants=[{id:'black-xs',color:'Black'},{id:'black-s',color:'Black'},{id:'white-s',color:'White'}];
  assert.deepEqual(imagesForVariantColor(entries,variants,'Black'),original);
  assert.deepEqual(imagesForVariantColor(entries,variants,'White'),[other]);
  assert.deepEqual(imagesForVariantColor(entries,variants,'missing'),entries);
  assert.equal(stylingProductPath('jacket','WOMENS',true),'/products/jacket?styling=women');
  assert.equal(stylingProductPath('jacket','MENS',true),'/products/jacket?styling=men');
  assert.equal(stylingProductPath('shirt','WOMENS',false),'/products/shirt');
  assert.equal(normaliseStylingLook('invalid'),'ALL');
});
test('Storefront mapping preserves curated order, role metadata, variants and unisex audience', async (t) => {
  const product = {
    id:'gid://shopify/Product/1', title:'Unisex Bomber Jacket', handle:'unisex-bomber-jacket',
    tags:["women's clothing"], productType:'Outerwear', descriptionHtml:'<p>Unisex fit</p>',
    priceRange:{minVariantPrice:{amount:'2499',currencyCode:'INR'}},
    images:{edges:original.map(({src,altText})=>({node:{url:src,altText}}))},
    variants:{edges:['XS','S'].map((size,idx)=>({node:{id:'gid://shopify/ProductVariant/'+idx,title:'Black / '+size,price:{amount:'2499',currencyCode:'INR'},selectedOptions:[{name:'Color',value:'Black'},{name:'Size',value:size}],image:{url:original[0].src}}}))},
  };
  const legacy = {...product,id:'gid://shopify/Product/2',title:'Unisex T-Shirt',handle:'unisex-shirt',productType:'T-Shirts',
    images:{edges:[{node:{url:'https://example.invalid/female_front.jpg',altText:'Female model'}},{node:{url:'https://example.invalid/male_front.jpg',altText:'Male model'}}]}};
  t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>({data:{products:{edges:[{node:product},{node:legacy}]}}})}));
  const products = await fetchShopifyProducts();
  const mapped = products.find(p=>p.handle===product.handle);
  const legacyMapped = products.find(p=>p.handle===legacy.handle);
  assert.equal(mapped.hasStylingViews,true);
  assert.equal(mapped.gender,'Unisex');
  assert.deepEqual(mapped.images.map(i=>i.src),original.map(i=>i.src));
  assert.deepEqual(mapped.images.map(i=>i.altText),original.map(i=>i.altText));
  assert.equal(mapped.priceINR,249900);
  assert.deepEqual(mapped.parsedVariants.map(v=>v.id),product.variants.edges.map(e=>e.node.id));
  assert.ok(mapped.images.every(img=>img.variantIds.length===2));
  assert.equal(legacyMapped.hasStylingViews,false);
  assert.deepEqual(legacyMapped.images.map(i=>i.src),sortProductImages(legacy.images.edges.map(e=>e.node.url)));
});

test('catalogue All keeps one male model for lead, hover and carousel; women opts in', () => {
  for (const audience of ['ALL','MENS','WOMENS']) {
    const look=cardStylingLook(audience,true);
    const cards=filterStylingImages(original,look);
    assert.equal(cards.length,5);
    assert.ok(cards.every(img=>imageStylingLook(img)===(audience==='WOMENS'?'WOMENS':'MENS')));
    assert.equal(cards[0],original[audience==='WOMENS'?1:0]);
    assert.equal(cards[1],original[audience==='WOMENS'?3:2]);
    assert.equal(stylingProductPath('jacket',look,true),'/products/jacket?styling='+(audience==='WOMENS'?'women':'men'));
  }
  assert.equal(cardStylingLook('WOMENS',false),'ALL');
  assert.equal(cardStylingLook('ALL',false),'ALL');
});
test('direct product starts with male images; explicit All still alternates and women stays female', () => {
  assert.equal(productEntryStylingLook(null),'MENS');
  assert.equal(productEntryStylingLook(''),'MENS');
  assert.equal(productEntryStylingLook('men'),'MENS');
  assert.equal(productEntryStylingLook('women'),'WOMENS');
  assert.equal(productEntryStylingLook('all'),'ALL');
  assert.deepEqual(filterStylingImages(original,productEntryStylingLook('all')),original);
  assert.equal(filterStylingImages(original,productEntryStylingLook(null)).length,5);
});
