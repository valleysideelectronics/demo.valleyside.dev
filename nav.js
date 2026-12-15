// Close the mobile menu after a link in it is tapped.
document.querySelectorAll('.nav-mobile a').forEach(function(a){a.addEventListener('click',function(){a.closest('details').removeAttribute('open');});});
