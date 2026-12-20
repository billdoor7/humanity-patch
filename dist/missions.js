// Pin anchors use the native 1536 × 1024 map coordinate system.
// A ticket number is only used inside the simulation.
const categories = {
  litter:{label:'Litter',icon:'bin',color:'#ff998a'},
  lights:{label:'Infrastructure',icon:'lamp',color:'#ffda59'},
  green:{label:'Environment',icon:'leaf',color:'#93e7a7'},
  route:{label:'Navigation',icon:'sign',color:'#86d8ff'},
  access:{label:'Accessibility',icon:'cone',color:'#c8b1ff'}
};
const missions = [
  [590,684,'litter','Beach cleanup','Granada Beach','Three snack wrappers washed up by the lifeguard tower. Tap all three to put them in the bin.','Picked up three snack wrappers at Granada Beach.','wrappers'],
  [977,550,'lights','Lights out','Ocean Boulevard','The streetlamp beside the green car went dark. The city already has a ticket for it. Follow the repair, then check the lamp next week.','Verified the streetlamp is working on Ocean Boulevard.','The lamp is glowing again and the path below it is lit.'],
  [206,490,'route','Pier detour','Belmont Pier','The game guide sends visitors to the wrong end of the pier. Set its entrance to the wooden ramp on the sand.','Corrected the pier entrance in the neighborhood guide.',['The ramp on the sand','The hut over the water']],
  [1347,272,'access','Bumpy crossing','Canal footbridge','A loose paving slab blocks the step-free approach to the bridge. Flag it for the simulated maintenance crew.','Confirmed a smooth approach to the canal bridge.','The crew reset the slab flush with the path.'],
  [1055,273,'green','Paws for a refill','Dog park','The park’s water bowl is empty. Tap the three water drops to refill it for the next thirsty pup.','Refilled the community water bowl at the dog park.','water'],
  [370,440,'lights','Bench on a break','Beach promenade','A bench has a broken seat. Someone has already flagged it for repairs. Check back when the crew finishes.','Verified a new seat on the promenade bench.','The bench now has a complete row of level slats.'],
  [1050,772,'litter','Fetch the litter','Rosie’s Dog Beach','A pup left three paper cups near the volleyball net. Tap the cups to clean up the play area.','Cleared three paper cups from Rosie’s Dog Beach.','cups'],
  [738,434,'access','Fading stripes','Ocean crosswalk','The pedestrian crossing has faded. Flag it in the demo so the crew can repaint the stripes.','Checked the freshly painted Ocean crosswalk.','Bright stripes now connect both curb ramps.'],
  [1387,701,'green','Keep it growing','Bayside trail','Three newly planted dune flowers need water. Tap each flower to water it.','Watered three new dune plants along the trail.','flowers'],
  [455,250,'access','Sidewalk snag','Granada Avenue','A damaged curb ramp has a repair ticket. Follow it to see when the simulated street crew finishes.','Verified the new curb ramp on Granada Avenue.','A smooth ramp now joins the sidewalk and the crosswalk.'],
  [1225,494,'route','Wrong pin','Shoreline cafés','The game guide put the ice cream stand in the canal. Choose its actual location under the red striped awning.','Moved the ice cream pin back to the café row.',['In the canal','Under the striped awning']],
  [715,295,'lights','Leaky sprinkler','Belmont gardens','Water is running down the walkway from a broken sprinkler. Flag the leak for a simulated repair.','Confirmed the garden sprinkler leak is fixed.','The sprinkler is off and the walkway is dry.']
].map(([x,y,category,title,place,story,note,task],id)=>({
  id,x,y,category,title,place,story,note,task,
  ...categories[category],kind:id%2===0?'fix':id%4===1?'follow':'report',
  total:id%2===0?20:id%4===1?25:35
}));
