using System;
using System.Collections.Generic;
using System.Linq;

// One serial has exactly one physical location. Moving a batch never mints new serials.
internal sealed class StockLedger {
    public enum Place:byte {Shelf,Hand,Cart,Bedside}
    readonly Place[][] slots;
    readonly string[] codes;
    int sku=-1;
    bool fromCart;
    public bool Locked {get;private set;}
    public int InHand=>sku<0?0:Count(sku,Place.Hand);
    public int Count(int row,Place where){
        int total=0;
        foreach(var loc in slots[row])if(loc==where)total++;
        return total;
    }
    public string[] Serials(int row){
        return Enumerable.Range(0,slots[row].Length).Where(k=>slots[row][k]==Place.Cart)
            .Select(k=>codes[row]+"-"+(k+1).ToString("00")).ToArray();
    }
    public string Labels(int row,Place where){
        var ids=new List<string>();
        for(int j=0;j<slots[row].Length;j++)if(slots[row][j]==where)ids.Add((j+1).ToString("00"));
        return codes[row]+" ["+string.Join(" ",ids)+"]";
    }
    public StockLedger(Item[] items,int capacity){
        codes=items.Select(t=>t.id).ToArray();
        if(codes.Distinct().Count()!=codes.Length)throw new ArgumentException("Duplicate stock id");
        slots=items.Select(t=>new Place[capacity]).ToArray();
    }
    public bool Pick(int row,int qty,bool returning){
        if(Locked||sku!=-1||row<0||row>=slots.Length||qty<=0)return false;
        var origin=returning?Place.Cart:Place.Shelf;
        if(Count(row,origin)<qty)return false;
        sku=row;fromCart=returning;
        for(int j=0;j<slots[row].Length&&qty>0;j++)if(slots[row][j]==origin){
            slots[row][j]=Place.Hand;qty--;
        }
        return true;
    }
    public bool PlaceAt(int row,bool returning,bool undo){
        if(Locked||sku<0||sku!=row||returning!=fromCart)return false;
        var dest=returning^undo?Place.Shelf:Place.Cart;
        for(int j=0;j<slots[row].Length;j++)if(slots[row][j]==Place.Hand)slots[row][j]=dest;
        sku=-1;return true;
    }
    // Sealed loads can only move one scanned serial from cart to hand, then back or to its receiver.
    public bool Transfer(int row,string serial,Place destination){
        if(!Locked||row<0||row>=slots.Length)return false;
        bool taking=destination==Place.Hand;
        if(taking?sku!=-1:sku!=row||(destination!=Place.Cart&&destination!=Place.Bedside))return false;
        var origin=taking?Place.Cart:Place.Hand;
        for(int j=0;j<slots[row].Length;j++){
            if(slots[row][j]!=origin||serial!=codes[row]+"-"+(j+1).ToString("00"))continue;
            slots[row][j]=destination;sku=taking?row:-1;
            return true;
        }
        return false;
    }
    public bool Seal(){
        if(Locked||sku!=-1||!slots.Any(s=>Array.IndexOf(s,Place.Cart)>=0))return false;
        Locked=true;return true;
    }
}
