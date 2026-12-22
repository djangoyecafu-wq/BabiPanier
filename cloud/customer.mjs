export function customer(edit){
 edit("['Aucun panier pour ces critères.'", "[data.some(a=>a.visible)?'Aucun panier pour ces critères.':'Les commerces n’ont pas encore de panier disponible. Reviens un peu plus tard.'")
 edit("$('#bill').innerHTML='<small>'", "$('#bill').innerHTML='<small>Simulation · '+esc(form.elements.mode.selectedOptions[0].textContent)+' · Aucun débit</small><small>'")
 edit("express?'Livraison '+money(charge)", "express?'Babi Express · livraison simulée '+money(charge)")
}
