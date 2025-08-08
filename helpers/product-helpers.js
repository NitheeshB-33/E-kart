var db=require('../config/connection')
var collection=require('../config/collections')
const { response } = require('express')
var ObjectId=require('mongodb').ObjectId
proId= require('mongodb')
module.exports={
    
  doAdminLogin: (adminData) => {
    return new Promise(async (resolve, reject) => {
      let response = {};
       admin=await db.get().collection(collection.ADMIN_COLLECTION).findOne({ email: adminData.email })

      if (admin) {
        if (adminData.password === admin.password) { 
          console.log("Admin login success");
          response.admin = admin;
          response.status = true;
          resolve(response);
        } else {
          console.log("Incorrect password");
          resolve({ status: false });
        }
      } else {
        console.log("Admin not found");
        resolve({ status: false });
      }
       
    });
  },



    addProduct:(product,callback)=>{   //callback
                                                        //db.get is defined function in connection.js and app.js for getting the database connection ,whenever we needs the database connection just call the db.get()
        db.get().collection('product').insertOne(product).then((data)=>{   ///promise
            callback(data.insertedId)
        })
    },
    getAllProducts:()=>{
        return new Promise(async(resolve,reject)=>{
            let products=await db.get().collection(collection.PRODUCT_COLLECTION).find().toArray()
            resolve(products)   //after fetching product datas from db ,and its(products) returns the data to (admin page) productHelper.getAllProducts().then((products)=>{ .....
        })
 },
 
 //method 1 :using asyn await
// getallUsers:()=>{
//     return new Promise(async(resolve,reject)=>{
//       let users=await db.get().collection(collection.USER_COLLECTION).find().toArray()
//         resolve(users)
//        })
// },

//method 2:using then
getallUsers:()=>{
    return new Promise((resolve,reject)=>{
       db.get().collection(collection.USER_COLLECTION).find().toArray().then((response)=>{
        resolve(response)
      })
       
       })
},
getallOrders:()=>{
    return new Promise(async(resolve,reject)=>{
        let orders=await db.get().collection(collection.ORDER_COLLECTION)
        .find({status:{$in:["shipped","placed"]}}).toArray()
        resolve(orders)
    })
},
 deleteProduct:(proId)=>{     //prodId ep20
    return new Promise((resolve,reject)=>{
        console.log(proId)
        //console.log(objectId(proId))
        db.get().collection(collection.PRODUCT_COLLECTION).deleteOne({_id:new ObjectId(proId)}).then((response)=>{
            resolve(response)
        })
    })
},
getProductDetails:(proId)=>{
    return new Promise((resolve,reject)=>{
        db.get().collection(collection.PRODUCT_COLLECTION).findOne({_id:new ObjectId(proId)}).then((product)=>{
            resolve(product)
        })
    })
},

updateProduct:(proId,proDetails)=>{
    return new Promise((resolve,reject)=>{
        db.get().collection(collection.PRODUCT_COLLECTION)
        .updateOne({_id:new ObjectId(proId)},{
            $set:{
                name:proDetails.name,
                description:proDetails.description,
                price:proDetails.price,
                category:proDetails.category
            }
        }).then((response)=>{
            resolve()
        })
    })
},

///*** 
UpdateOrderStatus:(orderId)=>{
    return new Promise((resolve,reject)=>{
        db.get().collection(collection.ORDER_COLLECTION)
        .updateOne({_id:new ObjectId(orderId)},
    {
        $set:{
            status:'shipped'
        }
    }).then((response)=>{
        resolve()
    })
    })
}
///*** 




}