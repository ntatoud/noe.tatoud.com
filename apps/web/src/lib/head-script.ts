// Matched by `html[data-filtering]` in index.css.
export const TAG_FILTERING_FLAG = 'filtering'

// Runs before hydration: hides the blog list until the tag filter can run.
export const HEAD_SCRIPT = `if(location.pathname.indexOf('/blog')===0&&/[?&]tag=/.test(location.search))document.documentElement.dataset.${TAG_FILTERING_FLAG}='';`
