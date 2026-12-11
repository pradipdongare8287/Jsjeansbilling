const express = require('express')
const Website = express()
const session = require('express-session')
const { read } = require('fs')

const util = require('util')
require('dotenv').config();


 function session_check(req,res,next){
    if(req.session.username=='admin'){
        next()
    }
    else{
        res.redirect('/login')
    }
 }

Website.use(session({
    secret:'Js_jens',
    resave:false,
    saveUninitialized:true
}))

Website.use(express.urlencoded({extended:true}))
Website.use(express.static('public'));
Website.set('views', './views');


Website.get('/',session_check,(req,res)=>{
    res.render('Software.ejs')
})

Website.get('/delete-products', session_check, (req, res) => {
    res.render('DeleteProducts.ejs');
});

Website.get('/login',(req,res)=>{
    res.render('login.ejs')
})


Website.post('/login_check', async (req, res) => {
    try {
        var { password } = req.body;

        // India current time (HHMM format)
        const currentTime = new Intl.DateTimeFormat('en-US', {
            timeZone: 'Asia/Kolkata',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        }).format(new Date()).replace(/[^0-9]/g, '');

        // console.log("Entered Password:", password);
        // console.log("Current Time Password:", currentTime);

        if (password === currentTime) {

                    req.session.username = 'admin';


                    req.session.save((err) => {
                        if (err) {
                            console.log("SESSION ERROR:", err);
                            return res.redirect('/login');
                        }

                        res.redirect('/');
                    });

                } 
        else {
            res.redirect('/login');
        }

    } catch (error) {
        console.log(error);
        res.redirect('/login');
    }
});

Website.get('/logout',(req,res)=>{
    req.session.destroy()
    res.redirect('/login')
})

    Website.listen(3000, () => {
        console.log("Server running on port 3000");
    });


