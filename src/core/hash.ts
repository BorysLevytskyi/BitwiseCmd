const hashUtils = {
    encodeHash: function(input:string):string {
        return encodeURIComponent(input.trim().replace(/\s/g,','));
    },
    decodeHash: function(hashValue:string):string {
        return decodeURIComponent(hashValue.replace(/^#/, '')).replace(/,/g,' ');
    },
    getArgs: function (hashValue:string) : string[] {

        const decodedHash = this.decodeHash(hashValue);
        const args : string[] = [];

        splitHashList(decodedHash).forEach(function(value) {
            args.push(value);
        });

        return args;
    }
};

export default hashUtils;

function splitHashList(str: string) : string[] {

    return str.split('||').filter(s => s.length > 0);
}