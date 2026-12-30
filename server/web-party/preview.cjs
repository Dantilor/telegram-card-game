'use strict';
// Only public card fields. Never include full instructions, plot summaries or plan contents.
const {films,shelves} = require('./leisure/movies.js');
const {ideas,routes} = require('./leisure/activities.js');
const {kitchen} = require('./leisure/recipes.js');
const card = ({id,title,kind,image,groups,time,minutes}) => ({id,title,kind,image,groups,time,minutes});
const data = {
  films:films.map(m=>({...card(m),year:m.year,genre:m.genre,format:m.format,animation:m.animation,region:m.region,country:m.country})),
  shelves:shelves.map(s=>({...card(s),movies:s.movies.map(m=>m.id)})),
  ideas:ideas.map(a=>({...card(a),cost:a.cost,place:a.place,theme:a.theme})),
  routes:routes.map(r=>({...card(r),items:{length:r.items.length}})),
  kitchen:kitchen.map(k=>({...card(k),category:k.category,equipment:k.equipment,ingredients:[]})),
};
require('fs').writeFileSync(__dirname+'/leisure/preview.js',`
export const {films,shelves,ideas,routes,kitchen}=${JSON.stringify(data)};
const byId=new Map(films.map(m=>[m.id,m]));
for(const s of shelves)s.movies=s.movies.map(id=>byId.get(id));
`);
