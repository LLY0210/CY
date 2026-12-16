'use strict';
const RecipeBook=(()=>{
  const {$,$$,modal}=Site;
  const book=$('#recipe-book'), list=$('#recipe-list'), pages=$('#recipe-pages');
  const prev=$('#recipe-prev'), next=$('#recipe-next');
  let recipes=[], current=0;

  function read(index,focus=true){
    current=index;
    book.classList.toggle('reading',focus);
    recipes.forEach(({page,button},i)=>{
      page.hidden=i!==index;
      button.setAttribute('aria-current',i===index?'page':'false');
    });
    prev.disabled=index===0;
    next.disabled=index===recipes.length-1;
    $('#recipe-number').textContent=(index+1)+' / '+recipes.length;
    pages.scrollTop=0;
    if(focus)$('h3',recipes[index].page).focus({preventScroll:true});
  }

  // Keep the photos inside the template until the first visit to the book.
  function show(){
    if(!recipes.length){
      pages.append($('#recipe-content').content);
      recipes=$$('article',pages).map((page,index)=>{
        const button=document.createElement('button');
        const thumb=$('img',page).cloneNode();
        thumb.alt='';
        const title=document.createElement('strong');
        title.textContent=$('h3',page).textContent;
        const subtitle=document.createElement('small');
        subtitle.textContent=page.dataset.kind;
        button.append(thumb,title,subtitle);
        button.onclick=()=>read(index);
        list.append(button);
        return {page,button};
      });
    }
    read(current,false);
    modal(book);
    recipes[current].button.scrollIntoView({block:'nearest'});
  }
  prev.onclick=()=>read(current-1);
  next.onclick=()=>read(current+1);
  $('#recipe-index').onclick=()=>{
    book.classList.remove('reading');
    recipes[current].button.focus();
  };
  return {show,close:()=>book.close(),get open(){return book.open;}};
})();
