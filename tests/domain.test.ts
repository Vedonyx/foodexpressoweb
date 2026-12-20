import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateTotals,workdays,csv,transitionOrder,queueMeal} from '../src/lib/domain.ts';
import {initialState} from '../src/lib/model.ts';
const base={rows:[{price:219,quantity:1}],points:240,redeem:true,deliveryFee:29,freeAbove:499};
test('coupon is applied before points and redemption respects the 20% cap',()=>{
 assert.deepEqual(calculateTotals({...base,coupon:{active:true,type:'percentage',value:10,minimum:199,maximum:80}}),{subtotal:219,discount:21,redeemed:39,delivery:29,total:188});
});
test('offers cannot bypass minimum order or use a paused code',()=>{
 const coupon={active:true,type:'fixed' as const,value:50,minimum:349,maximum:50};
 assert.equal(calculateTotals({...base,redeem:false,coupon}).discount,0);
 assert.equal(calculateTotals({...base,redeem:false,rows:[{price:500,quantity:1}],coupon:{...coupon,active:false}}).discount,0);
});
test('free delivery threshold, wallet cap and empty bag stay consistent',()=>{
 assert.equal(calculateTotals({...base,rows:[{price:499,quantity:1}],points:5}).total,494);
 assert.deepEqual(calculateTotals({...base,rows:[]}),{subtotal:0,discount:0,redeemed:0,delivery:0,total:0});
});
test('meal calendar skips weekends and spans month boundaries',()=>{
 assert.deepEqual(workdays('2026-11-28',5),['2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04']);
 assert.equal(workdays('2026-11-30',20).length,20);
 assert.deepEqual(workdays('',5),[]);
 assert.deepEqual(workdays('not-a-date',5),[]);
});
test('delivered loyalty is awarded only once, to both wallet views',()=>{
 const s=initialState(),old=s.profile.points;const id=s.orders[0].id;
 const next=transitionOrder(s,id,'Delivered');const earned=Math.floor(s.orders[0].subtotal*s.settings.pointsPerRupee);
 assert.equal(next.profile.points,old+earned);assert.equal(next.customers[0].points,old+earned);
 assert.strictEqual(transitionOrder(next,id,'Delivered'),next);
 assert.strictEqual(transitionOrder(next,id,'Cancelled'),next);
});
test('cancellation restores reserved stock and points exactly once',()=>{
 const s=initialState();s.orders[0].redeemed=39;s.products[0].stock=58;
 const n=transitionOrder(s,s.orders[0].id,'Cancelled');
 assert.equal(n.products[0].stock,60);assert.equal(n.profile.points,s.profile.points+39);
 assert.strictEqual(transitionOrder(n,s.orders[0].id,'Cancelled'),n);
});
test('queueing reserves one credit, skips selected dates and avoids duplicate meals',()=>{
 const s=planState();s.subscriptions[0].skipped=['2030-12-02'];
 const first=queueMeal(s,'LC-204','TEST-1');assert.equal(first.order?.mealDate,'2030-12-03');assert.equal(first.state.subscriptions[0].remaining,4);
 const second=queueMeal(first.state,'LC-204','TEST-2');assert.equal(second.order?.mealDate,'2030-12-04');
 const cancelled=transitionOrder(first.state,'TEST-1','Cancelled');assert.equal(cancelled.subscriptions[0].remaining,5);assert.deepEqual(cancelled.subscriptions[0].served,[]);
});
test('paused plans and unavailable meals cannot enter the kitchen queue',()=>{
 const s=planState();s.subscriptions[0].status='Paused';assert.ok(queueMeal(s,'LC-204','TEST').error);
 s.subscriptions[0].status='Active';s.products[0].stock=0;assert.ok(queueMeal(s,'LC-204','TEST').error);
});
test('historical orders keep snapshots after the product is changed',()=>{
 const s=initialState();const original=s.orders[0].items[0].name;s.products[0].name='Renamed';s.products[0].price=999;
 assert.equal(s.orders[0].items[0].name,original);assert.notEqual(s.orders[0].items[0].price,999);
});
test('CSV escaping preserves quotes and prevents spreadsheet formula evaluation',()=>{
 assert.equal(csv([['Name','Note'],['=2+2','He said "hello"']]),'"Name","Note"\r\n"\'=2+2","He said ""hello"""');
});

function planState(){const s=initialState();s.subscriptions=[{id:'LC-204',customerId:'c001',customer:'Aarav',name:'5-lunch pass',meals:5,remaining:5,pricePerMeal:200,status:'Active',start:'2030-12-02',slot:'12:30–1:00 PM',address:'Office',diet:'Vegetarian',dates:['2030-12-02','2030-12-03','2030-12-04'],selectedMeals:{'2030-12-02':'veg-thali','2030-12-03':'rajma-rice','2030-12-04':'chole-rice'},skipped:[]}];return s;}
