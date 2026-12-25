export interface Guide { slug: string; title: string; intro: string; image: string; pos?: string; minutes: number; source: string; links: [string, string][]; body?: { h: string; p?: string[]; l?: string[] }[] }
/** Guides réécrits à partir des articles publiés sur le blog d'Office Square. */
export const guides: Guide[] = [
  { slug: 'regler-son-siege', title: 'Régler son siège, dans l’ordre', intro: 'Un bon siège mal réglé reste inconfortable. Six gestes suffisent, en commençant par la hauteur.', image: '3863', pos: '50% 45%', minutes: 3, source: 'reglage-chaise-de-bureau', links: [['/sieges/travail/?bras=4D&lomb=Réglable', 'Voir les sièges les plus réglables'], ['/trouver-mon-siege/', 'Trouver mon siège']] },
  {
    slug: 'lire-une-fiche-technique', title: '4D, classe 3, maille : lire une fiche technique', intro: 'Quelques mots reviennent sur toutes les fiches de sièges. Voici ce qu’ils changent vraiment.', image: '3311', pos: '50% 60%', minutes: 3, source: '4d-classe-3-mesh', links: [['/sieges/travail/', 'Comparer les sièges de travail']],
    body: [
      { h: 'Le vérin : classe 3 ou classe 4', p: ['Le vérin règle la hauteur et porte tout le poids. La classe 3 est le standard professionnel et convient à un bureau classique. La classe 4 est plus épaisse : elle vise les usages intensifs, comme un poste de garde ou un siège partagé jour et nuit.'] },
      { h: 'Les accoudoirs : de 1D à 4D', p: ['Le chiffre compte les directions de réglage.'], l: ['2D : deux directions, le plus souvent la hauteur et une autre.', '3D : une direction de plus.', '4D : hauteur, largeur, profondeur et orientation.'], },
      { h: 'Plus de réglages, est-ce mieux ?', p: ['Seulement si vous vous en servez. Pour un poste partagé entre plusieurs personnes, le 4D a du sens. Pour une salle de réunion, des accoudoirs fixes suffisent.'] },
      { h: 'Maille ou tissu', p: ['La maille laisse passer l’air : elle convient aux bureaux exposés au soleil. Le tissu rembourré est plus enveloppant. Son confort dépend de la densité de la mousse, indiquée sur les fiches quand le fabricant la donne.'] },
      { h: 'Le mécanisme synchrone', p: ['Le dossier et l’assise s’inclinent ensemble. Le dos reste soutenu quand vous vous penchez pour écrire et quand vous vous adossez pour réfléchir.'] },
    ],
  },
  {
    slug: 'budget-limite', title: 'Budget limité : où investir d’abord', intro: 'Tout n’a pas besoin du même niveau. Commencez par ce qu’on utilise le plus d’heures par jour.', image: '3882', pos: '50% 60%', minutes: 3, source: 'amenager-bureau-budget-limite', links: [['/bureaux/partages/', 'Voir les postes partagés'], ['/projet/', 'Présenter mon projet']],
    body: [
      { h: 'Partez des usages, pas des meubles', p: ['Avant d’acheter, notez pour chaque poste :'], l: ['les tâches réalisées et le nombre d’écrans', 'ce qui doit rester sur le plateau', 'le temps passé assis chaque jour', 'la place réellement disponible'] },
      { h: 'D’abord les postes, et d’abord les sièges', p: ['Un siège occupé plusieurs heures par jour passe avant la décoration. Regardez ce que vous obtenez : hauteur, soutien du dossier, accoudoirs, profondeur d’assise. Le modèle le plus cher n’est pas forcément le bon.'] },
      { h: 'Ensuite les bureaux', p: ['Pour un poste opérationnel, les dimensions, la solidité et le passage des câbles comptent plus que la finition. Un plateau partagé de quatre ou six places crée un ensemble cohérent.'] },
      { h: 'Gardez l’image pour les lieux qui la portent', p: ['Un accueil qui reçoit des clients ou un bureau de direction méritent plus d’attention qu’une salle peu utilisée.'] },
    ],
  },
  {
    slug: 'salle-attente-cabinet', title: 'Une salle d’attente qui rassure', intro: 'Dans un cabinet médical ou juridique, la relation commence avant le rendez-vous.', image: '3850', pos: '50% 70%', minutes: 2, source: 'design-et-psychologie', links: [['/accueil-lounge/', 'Voir les fauteuils et canapés'], ['/sieges/reunion-accueil/', 'Voir les chaises visiteurs']],
    body: [
      { h: 'De petits îlots plutôt qu’une rangée', p: ['Des sièges groupés par deux ou trois respectent l’intimité de chacun mieux qu’une longue ligne contre le mur.'] },
      { h: 'Un bureau de consultation proche et ordonné', p: ['Un plateau dégagé, des caissons fermés et des câbles invisibles donnent une impression de rigueur. Le bois apporte de la chaleur à un lieu technique.'] },
      { h: 'Des couleurs calmes', p: ['Des tons neutres, avec quelques touches de vert, apaisent un espace où l’on patiente.'] },
    ],
  },
];
