
var express = require('express');
//const { render }=require('../app')
var router = express.Router();
var productHelper=require('../helpers/product-helpers');
const userHelper = require('../helpers/user-helpers');
const { response } = require('../app');
const verifyLogin = (req, res, next) => {
  if (req.session.admin && req.session.admin.loggedIn) { 
    next();
  } else {
    res.redirect("/admin/adminLogin");
  }
};

router.get('/', verifyLogin, (req, res) => {  //next
  productHelper.getAllProducts().then((products) => {            
    res.render('admin/view-products', { products, admin: true });
  });
});

router.get('/adminLogin', (req, res) => {
  res.render('admin/adminLogin', { loginErr: req.session.adminLoginErr });
  req.session.adminLoginErr = false;
});

router.post('/adminLogin', (req, res) => {
  productHelper.doAdminLogin(req.body).then((response) => {
    if (response.status) {
      console.log(response)
      req.session.admin = { loggedIn: true };
      res.redirect('/admin');   //user route is / and admin route is /admin
    } else {
      req.session.adminLoginErr = "INVALID";
      res.redirect('/admin/adminLogin');
    }
  });
});

router.get('/logout',(req,res)=>{
  req.session.admin=null
  req.session.adminLoggedIn=false     
  res.redirect('/admin/adminLogin')
})




router.get('/allproducts',verifyLogin, function(req, res, next) {
  
  productHelper.getAllProducts().then((products)=>{           
    //console.log(products)
  res.render('admin/view-products',{products,admin:true})
  })
  
});

// router.get('/allUsers',(req,res)=>{
//   productHelper.getallUsers().then((users)=>{
//     res.render('admin/all-users',{users,admin:true})
//   })
// })

router.get('/allUsers',verifyLogin,(req,res)=>{
  productHelper.getallUsers().then((response)=>{
    res.render('admin/all-users',{response,admin:true})
  })
})

router.get('/allOrders',verifyLogin,(req,res)=>{
  productHelper.getallOrders().then((orders)=>{
    res.render('admin/all-Orders',{orders,admin:true})
  })
})
///*** 
router.get('/update-order-status/:id',(req,res)=>{
  let orderId=req.params.id
  productHelper.UpdateOrderStatus(orderId).then((response)=>{
    res.redirect('/admin/allOrders')
  })
})
///*** 
router.get('/add-product', (req,res)=>{    //for addproduct form from the request
  res.render('admin/add-product')
})

router.post('/add-product',(req,res)=>{    //after addproduct to the form ,then to get the values
  console.log(req.body);
  console.log(req.files.image)
  
  productHelper.addProduct(req.body,(id)=>{
    let image=req.files.image;
    image.mv('./public/product-images/'+id+'.jpg',(err,done)=>{  //mv is a middlewear heare fileUpload is the middlewear
      if(!err){
        res.render('admin/add-product')
      }else{
        console.log(err);
      }
    })

    
  })
  
})

router.get('/delete-product/:id',(req,res)=>{
  let proId=req.params.id
  console.log(proId)
  productHelper.deleteProduct(proId).then((response)=>{
    res.redirect('/admin/')
  })

})

router.get('/edit-product/:id',async (req,res)=>{
  let product=await productHelper.getProductDetails(req.params.id)
  console.log(product)
  res.render('admin/edit-products',{product})
})

router.post('/edit-product/:id',(req,res)=>{
  let id=req.params.id
  productHelper.updateProduct(req.params.id,req.body).then(()=>{
    res.redirect('/admin')
    if(req.files.image){
      let image=req.files.image
      image.mv('./public/product-images/'+id+'.jpg')
    }
  })
})








module.exports = router; 
