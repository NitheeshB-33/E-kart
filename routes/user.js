var express = require('express');
var router = express.Router();
var productHelper=require('../helpers/product-helpers')
const userHelper=require('../helpers/user-helpers')
const verifyLogin=(req,res,next)=>{
  if(req.session.userLoggedIn){ 
    //if(req.session.userLoggedIn){  //userLoggedIn in last part but some code error after this modification*
    next()
  }else{
    res.redirect("/login")
  }
}

/* GET home page. */
router.get('/', async function(req, res, next) {
    let user=req.session.user
    console.log(user);
    let cartCount=null
    if(req.session.user){
    cartCount=await userHelper.getCartCount(req.session.user._id)
    }
    productHelper.getAllProducts().then((products)=>{     
     
    res.render('user/view-products',{products,user,cartCount})
    })
});

router.get('/login',(req,res)=>{
  if(req.session.user){ //req.session.loggedIn  
    res.redirect('/')
  }else{

  res.render('user/login',{"loginErr":req.session.userLoginErr}) 
  req.session.userLoginErr=false
  }
})

router.get('/signup',(req,res)=>{
  res.render('user/signup')
 })
router.post('/signup',(req,res)=>{
  userHelper.doSignup(req.body).then((response)=>{
        console.log(response)
        
        req.session.user=response          
        req.session.userLoggedIn=true      
        res.redirect('/')
  })
})



router.post('/login',(req,res)=>{
  userHelper.doLogin(req.body).then((response)=>{
    if(response.status){
      
      req.session.user=response.user
      req.session.userLoggedIn=true
      res.redirect('/')
    }else{
      req.session.userLoginErr="INVALID USERNAME OR PASSWORD"
      res.redirect('/login')
    }
  })
})


router.get('/logout',(req,res)=>{
  req.session.user=null
  req.session.userLoggedIn=false     ////userLoggedIn in last part but some code error after this modification*
  res.redirect('/')
})

router.get('/cart',verifyLogin,async(req,res)=>{
  let products=await userHelper.getCartProducts(req.session.user._id)
  let totalValue=0
  if(products.length>0){
     totalValue=await userHelper.getTotalAmount(req.session.user._id)
  }

  console.log(products)
  let user=req.session.user._id
  res.render('user/cart',{products,user,totalValue})
})

////////
router.get('/cart-remove/:id',(req,res)=>{
  let proId=req.params.id
  userHelper.cartRemove(proId,req.session.user._id).then(()=>{
    res.redirect('/cart')
  })
})
//////

router.get('/add-to-cart/:id',(req,res)=>{       //add-to-cart in public->js file
  userHelper.addToCart(req.params.id,req.session.user._id).then(()=>{
    res.json({status:true})
  })
})

router.post('/change-product-quantity',(req,res,next)=>{
  userHelper.changeProductQuantity(req.body).then(async(response)=>{
    response.total=await userHelper.getTotalAmount(req.body.user)   //(req.body.user) ep27   also ep30* (req.body.user._id) 
    res.json(response)
  })
})

router.get('/place-order',verifyLogin,async(req,res)=>{
  let total=await userHelper.getTotalAmount(req.session.user._id)
  res.render('user/place-order',{total,user:req.session.user})
})

router.post('/place-order',async(req,res)=>{
  let products=await userHelper.getCartProductList(req.body.userId)
  let totalPrice=await userHelper.getTotalAmount(req.body.userId)
  userHelper.placeOrder(req.body,products,totalPrice).then((orderId)=>{
    if(req.body['payment-method']==='COD'){
      res.json({codSuccess:true})
    }else{
      userHelper.generateRazorpay(orderId,totalPrice).then((response)=>{
        res.json(response)
      })
    }
    
  })
})

router.get('/order-success',(req,res)=>{
  res.render('user/order-success',{user:req.session.user})
})

router.get('/orders',async(req,res)=>{
  let orders=await userHelper.getUserOrders(req.session.user._id)
  res.render('user/orders',{user:req.session.user,orders})
})

router.get('/view-order-products/:id',async(req,res)=>{
  let products=await userHelper.getOrderProducts(req.params.id)
  res.render('user/view-order-products',{user:req.session.user,products})
})

router.post('/verify-payment',(req,res)=>{
  console.log(req.body)
  userHelper.verifyPayment(req.body).then(()=>{
    userHelper.changePaymentStatus(req.body['order[receipt]']).then(()=>{
      console.log("payment successfull")
      res.json({status:true})
    })
  }).catch((err)=>{
    console.log(err);
    res.json({status:false,errMsg:''})
  })
})

module.exports = router;


//creating a middleware for common login check tasks //suppose there is lot of tasks we want check the user is logedin or not, instead everytime creating and checking logged in section we use middlewear to check just call for comman tasks




//chatgpt

// router.post('/signup', async (req, res) => {
//   try {
//     console.log(req.body);  // Log the request body to check its structure
//     await usertHelper.doSignup(req.body);  // Await the result of doSignup
//     res.redirect('/login');  // Redirect to login after successful signup
//   } catch (err) {
//     console.error('Error during signup:', err);
//     res.render('user/signup', { error: err });  // Display an error if signup fails
//   }
// });




